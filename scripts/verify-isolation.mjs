// Opt-in integration test. Only admin-created disposable accounts are removed.
// Never send emails or persist privileged keys or sessions.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { readHostedConfig } from "./hosted-config.mjs";

const cli = (...args) =>
	JSON.parse(
		execFileSync("supabase", [...args, "-o", "json"], { encoding: "utf8" }),
	);
function credentials() {
	if (process.argv[2] === "local") {
		const s = cli("status");
		if (new URL(s.API_URL).hostname !== "127.0.0.1")
			throw new Error("Local stack required.");
		return { api: s.API_URL, key: s.ANON_KEY, adminKey: s.SERVICE_ROLE_KEY };
	}
	const config = readHostedConfig();
	if (process.argv[2] !== config.ref)
		throw new Error(
			"Provide the configured project reference to run hosted tests.",
		);
	const keys = cli(
		"projects",
		"api-keys",
		"--remote=" + config.ref,
		"--reveal",
	);
	const adminKey =
		keys.find((k) => k.type === "secret" && k.name === "default")?.api_key ??
		keys.find((k) => k.name === "service_role")?.api_key;
	if (!adminKey) throw new Error("Missing project admin key.");
	return { ...config, adminKey };
}
const { api, key, adminKey, site } = credentials();
const client = (k = key) =>
	createClient(api, k, {
		auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false,
		},
	});
const admin = client(adminKey);
const ids = [];
let cover;
const check = (condition, step) => {
	if (!condition) throw new Error(step);
};
async function ok(op, step) {
	const { error, data } = await op;
	check(
		!error,
		step + " failed (" + (error?.status ?? error?.code ?? "unknown") + ")",
	);
	return data;
}
async function account() {
	const email = "folio-" + randomUUID() + "@example.com",
		password = randomUUID();
	const { user } = await ok(
		admin.auth.admin.createUser({ email, password, email_confirm: true }),
		"Create fixture",
	);
	ids.push(user.id);
	const db = client();
	await ok(db.auth.signInWithPassword({ email, password }), "Sign in");
	return { db, email };
}
try {
	const { db: a, email } = await account();
	const { db: b } = await account();
	for (const [table, row] of [
		["books", { title: "Folio test", notes: "private" }],
		["series_wishes", { title: "Test wish" }],
		["reading_goals", { target: 10, year: 2026 }],
	]) {
		await ok(a.from(table).insert(row).select().single(), "Create " + table);
		const visible = await ok(
			b.from(table).select("user_id").eq("user_id", ids[0]),
			"Read " + table,
		);
		check(!visible.length, "Cross-account visibility in " + table);
		const removed = await ok(
			b.from(table).delete().eq("user_id", ids[0]).select("user_id"),
			"Delete " + table,
		);
		check(!removed.length, "Cross-account delete in " + table);
		await ok(a.from(table).select().single(), "Recheck " + table);
	}
	const bucket = (db) => db.storage.from("book-covers");
	const path = ids[0] + "/" + randomUUID() + ".png";
	await ok(
		bucket(a).upload(
			path,
			Buffer.from(
				"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
				"base64",
			),
			{ contentType: "image/png" },
		),
		"Upload",
	);
	cover = path;
	await ok(bucket(a).download(path), "Download");
	check((await bucket(b).download(path)).error, "Cross-account cover download");
	console.log(
		"Owner read and write and cross-account isolation checks passed.",
	);
	const { properties } = await ok(
		admin.auth.admin.generateLink({
			type: "recovery",
			email,
			options: { redirectTo: site },
		}),
		"Generate recovery",
	);
	if (site) check(properties.redirect_to === site, "Incorrect recovery URL");
	const reset = client();
	await ok(
		reset.auth.verifyOtp({
			type: "recovery",
			token_hash: properties.hashed_token,
		}),
		"Verify reset",
	);
	const password = randomUUID();
	await ok(reset.auth.updateUser({ password }), "Update password");
	await ok(
		client().auth.signInWithPassword({ email, password }),
		"Sign in after reset",
	);
	console.log("Recovery and sign-in passed without sending email.");
	const response = await ok(
		b.functions.invoke("metadata-lookup", { body: { query: "9780261102217" } }),
		"Metadata",
	);
	check(response.results?.length, "Expected live ISBN result");
	console.log("Authenticated ISBN lookup passed", response.results[0].source);
	if (process.argv.includes("--extended"))
		await verifyPortabilityAndFallback(a, b);
} finally {
	const failures = [];
	if (cover)
		try {
			await ok(
				admin.storage.from("book-covers").remove([cover]),
				"Cover cleanup",
			);
		} catch {
			failures.push(cover);
		}
	for (const id of ids)
		try {
			await ok(admin.auth.admin.deleteUser(id), "User cleanup");
		} catch {
			failures.push(id);
		}
	check(
		!failures.length,
		"Manual fixture cleanup required " + failures.join(", "),
	);
	console.log("Fixture cleanup complete.");
}

async function verifyPortabilityAndFallback(a, b) {
	const { exportCollection, readCollection, reviewCollection } = await import(
		"../src/features/library/portability.ts"
	);
	const { fromStoredBook } = await import("../src/backend/book-mapper.ts");
	await ok(
		a.from("books").insert({
			title: "Archived, book",
			archived_at: new Date().toISOString(),
			notes: "Unicode — 日本語",
		}),
		"Archive fixture",
	);
	const exportFrom = async (db, csv) => {
		const books = await ok(db.from("books").select(), "Read books");
		const wishes = await ok(db.from("series_wishes").select(), "Read wishes");
		return exportCollection(
			books.filter((x) => !x.archived_at).map(fromStoredBook),
			books.filter((x) => x.archived_at).map(fromStoredBook),
			wishes,
			csv,
		);
	};
	for (const csv of [false, true]) {
		const text = await exportFrom(a, csv);
		const { rows, issues } = reviewCollection(
			readCollection(text, csv),
			[],
			[],
		);
		check(!issues.length && rows.length === 3, "Review failed");
		check(
			(await ok(
				b.rpc("import_collection", { owner_id: ids[1], records: rows }),
				"Import",
			)) === 3,
			"Import count",
		);
		check((await exportFrom(b, csv)) === text, "Round trip mismatch");
		const duplicate = await b.rpc("import_collection", {
			owner_id: ids[1],
			records: rows,
		});
		check(
			duplicate.error && (await exportFrom(b, csv)) === text,
			"Duplicate rollback",
		);
		await ok(
			b.from("books").delete().eq("user_id", ids[1]),
			"Clear imported fixture",
		);
		await ok(
			b.from("series_wishes").delete().eq("user_id", ids[1]),
			"Clear imported wish",
		);
		console.log(
			csv ? "CSV" : "JSON",
			"round trip and duplicate rejection passed",
		);
	}
	for (const query of [
		"intitle:the+hobbit inauthor:tolkien",
		"inauthor:Tolkien intitle:Hobbit",
		"intitle:Frankenstein inauthor:Shelley",
	]) {
		const fallback = await ok(
			b.functions.invoke("metadata-lookup", { body: { query } }),
			"Google fallback",
		);
		if (fallback.results.some((x) => x.source === "Google Books")) {
			console.log("Google Books fallback passed", fallback.results.length);
			return;
		}
		console.log("Fallback attempt", fallback.results.length, fallback.warnings);
		await new Promise((resolve) => setTimeout(resolve, 2000));
	}
	throw new Error("No Google Books result");
}
