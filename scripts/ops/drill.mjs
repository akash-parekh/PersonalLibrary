// Only disposable fixtures in the local Folio stack. No production restore path.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { digest, open, seal } from "./archive.mjs";

const local = JSON.parse(execFileSync("supabase", ["status", "-o", "json"]));
assert.equal(new URL(local.API_URL).hostname, "127.0.0.1");
const client = (k) =>
	createClient(local.API_URL, k, {
		auth: { persistSession: false, autoRefreshToken: false },
	});
const admin = client(local.SERVICE_ROLE_KEY);
const ids = [];
const ok = async (task) => {
	const { data, error } = await task;
	if (error) throw Error("Local operation failed " + error.code);
	return data;
};
async function account() {
	const db = client(local.ANON_KEY);
	const login = {
		email: randomUUID() + "@example.com",
		password: randomUUID(),
	};
	const { user } = await ok(
		admin.auth.admin.createUser({ ...login, email_confirm: true }),
	);
	ids.push(user.id);
	await ok(db.auth.signInWithPassword(login));
	return db;
}
const bucket = (db) => db.storage.from("book-covers");
let path;
try {
	const a = await account(),
		b = await account();
	const owner = ids[0];
	path = owner + "/" + randomUUID() + ".png";
	const png = Buffer.from(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
		"base64",
	);
	await ok(bucket(a).upload(path, png, { contentType: "image/png" }));
	await ok(
		a.from("books").insert([
			{
				title: "Archive",
				archived_at: new Date().toISOString(),
				notes: "Private",
				cover: { source: "Upload", path },
			},
			{ title: "Active", notes: "", archived_at: null, cover: null },
		]),
	);
	await ok(a.from("series_wishes").insert({ title: "Wish" }));
	await ok(a.from("reading_goals").insert({ year: 2026, target: 12 }));
	const sql = readFileSync("scripts/ops/snapshot.sql", "utf8");
	const raw = JSON.parse(
		execFileSync(
			"docker",
			[
				"exec",
				"-i",
				"supabase_db_PersonalLibrary",
				"psql",
				"-XAtq",
				"-U",
				"postgres",
				"-d",
				"postgres",
				"-v",
				"ON_ERROR_STOP=1",
			],
			{ input: sql, encoding: "utf8" },
		),
	);
	const item = raw.objects.find((x) => x.path === path);
	const response = await fetch(
		local.API_URL + "/storage/v1/object/authenticated/book-covers/" + path,
		{
			headers: {
				apikey: local.SERVICE_ROLE_KEY,
				Authorization: "Bearer " + local.SERVICE_ROLE_KEY,
			},
			redirect: "error",
		},
	);
	assert.equal(response.status, 200);
	const bytes = Buffer.from(await response.arrayBuffer());
	const data = {
		format: 1,
		project: "local",
		created: new Date().toISOString(),
		migrations: ["1"],
		schema: ["fixture"],
		private: raw.private,
		users: raw.users.filter((u) => u.id === owner),
		objects: [
			{ ...item, content: bytes.toString("base64"), sha256: digest(bytes) },
		],
	};
	for (const k of ["books", "wishes", "goals"])
		data[k] = raw[k].filter((r) => r.user_id === owner);
	const key = randomBytes(32);
	const saved = seal(data, key);
	const tables = {
		books: "books",
		wishes: "series_wishes",
		goals: "reading_goals",
	};
	for (const name of Object.values(tables))
		await ok(a.from(name).delete().eq("user_id", owner));
	await ok(bucket(a).remove([path]));
	assert.ok((await bucket(a).download(path)).error);
	const restored = open(saved, key, "local");
	await ok(
		bucket(a).upload(path, Buffer.from(restored.objects[0].content, "base64"), {
			contentType: item.type,
		}),
	);
	for (const [k, table] of Object.entries(tables)) {
		await ok(a.from(table).insert(restored[k]));
		const other = await ok(
			b.from(table).select("user_id").eq("user_id", owner),
		);
		assert.equal(other.length, 0);
	}
	const books = await ok(a.from("books").select());
	assert.equal(books.length, 2);
	assert.equal(books.find((x) => x.archived_at)?.cover.path, path);
	assert.ok((await bucket(b).download(path)).error);
	assert.ok(
		Buffer.from(
			await (await ok(bucket(a).download(path))).arrayBuffer(),
		).equals(png),
	);
	console.log(
		"Local restore passed for active and archived books, wishes, goals, owner-only cover bytes and second-account denial.",
	);
} finally {
	if (path) await ok(bucket(admin).remove([path]));
	for (const id of ids) await ok(admin.auth.admin.deleteUser(id));
}
