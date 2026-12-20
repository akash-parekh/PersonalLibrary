import { spawnSync } from "node:child_process";
import {
	appendFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	renameSync,
	statSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
	day,
	digest,
	expired,
	logIssues,
	open,
	seal,
	transition,
} from "./archive.mjs";

process.umask(0o077);
process.chdir(import.meta.dirname);
const cfg = JSON.parse(readFileSync("settings.json", "utf8"));
const { ref, site, api, key, folder } = cfg;
const remote = "--remote=" + ref;
const read = (file) => readFileSync(file, "utf8");
function exec(program, args, input) {
	const r = spawnSync(program, args, {
		encoding: "utf8",
		timeout: 90000,
		maxBuffer: 128 * 1024 * 1024,
		input,
		stdio: ["pipe", "pipe", "pipe"],
	});
	if (r.status !== 0) throw Error("command failed");
	return r.stdout.trim();
}
const secret = (name) =>
	exec("/usr/bin/security", [
		"find-generic-password",
		"-a",
		ref,
		"-s",
		"app.folio." + name,
		"-w",
	]);
const supa = (...args) => JSON.parse(exec("/opt/homebrew/bin/supabase", args));
const query = (file) => {
	const result = supa(
		"db",
		"query",
		remote,
		"--read-only",
		"--file",
		file,
		"--output-format",
		"json",
	);
	return Array.isArray(result) ? result : result.rows;
};
const snapshot = () => query("snapshot.sql")[0].snapshot;
function notify(message) {
	exec(
		"/usr/bin/python3",
		["notify.py"],
		JSON.stringify({
			...message,
			login: cfg.login,
			sender: cfg.sender,
			recipient: cfg.recipient,
			key: Buffer.from(secret("brevo"), "base64").toString("utf8"),
		}),
	);
}
function log(data) {
	if (existsSync("status.jsonl") && statSync("status.jsonl").size > 1048576)
		renameSync("status.jsonl", "previous.jsonl");
	appendFileSync(
		"status.jsonl",
		JSON.stringify({ time: new Date().toISOString(), ...data }) + "\n",
	);
}
function write(file, bytes) {
	const tmp = file + "." + process.pid + ".tmp";
	writeFileSync(tmp, bytes, { flag: "wx", mode: 0o600 });
	renameSync(tmp, file);
}
async function get(url, options = {}) {
	return fetch(url, {
		...options,
		redirect: "error",
		signal: AbortSignal.timeout(30000),
	});
}
async function backup() {
	const encryption = Buffer.from(secret("archive"), "hex");
	const today = day();
	const path = join(folder, today + ".folio");
	mkdirSync(folder, { recursive: true, mode: 0o700 });
	if (!existsSync(path) || process.argv[2] === "drill") {
		const data = snapshot();
		const before = JSON.stringify(data);
		if (JSON.stringify(data.migrations) !== JSON.stringify(cfg.migrations))
			throw Error("Migrations changed");
		if (data.objects.length) {
			const keys = supa(
				"projects",
				"api-keys",
				remote,
				"--reveal",
				"-o",
				"json",
			);
			const k =
				keys.find((x) => x.type === "secret" && x.name === "default")
					?.api_key ?? keys.find((x) => x.name === "service_role")?.api_key;
			if (!k) throw Error("Missing service key");
			for (const item of data.objects) {
				if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpeg|png|webp)$/.test(item.path))
					throw Error("Unexpected cover path");
				const headers = { apikey: k };
				if (!k.startsWith("sb_secret_")) headers.Authorization = "Bearer " + k;
				const response = await get(
					api + "/storage/v1/object/authenticated/book-covers/" + item.path,
					{ headers },
				);
				if (!response.ok) throw Error("Storage read");
				const bytes = Buffer.from(await response.arrayBuffer());
				item.content = bytes.toString("base64");
				item.sha256 = digest(bytes);
			}
			if (JSON.stringify(snapshot()) !== before)
				throw Error("Library changed during backup");
		}
		const archive = {
			...data,
			project: ref,
			format: 1,
			created: new Date().toISOString(),
			schema: cfg.migrations.map((v) => read("schema/" + v + ".sql")),
		};
		const bytes = seal(archive, encryption);
		open(bytes, encryption, ref);
		if (process.argv[2] === "drill")
			return { verified: true, source: "live read-only" };
		write(path, bytes);
	}
	const restored = open(readFileSync(path), encryption, ref);
	if (day(new Date(restored.created)) !== today) throw Error("Wrong date");
	for (const file of readdirSync(folder))
		if (expired(file)) unlinkSync(join(folder, file));
	return { date: today, bytes: statSync(path).size, verified: true };
}
async function run() {
	const issues = [];
	const report = {};
	async function check(name, task) {
		try {
			await task();
		} catch {
			issues.push(name);
		}
	}
	await check("daily backup", async () => {
		report.backup = await backup();
	});
	await check("web app", async () => {
		const page = await get(site);
		const js = (await page.text()).match(/src="([^"]+\.js)"/)?.[1];
		if (!page.ok || !js) throw Error();
		const asset = new URL(js, site);
		if (asset.origin !== new URL(site).origin) throw Error();
		const bundle = await get(asset);
		if (!bundle.ok || !(await bundle.text()).includes(api)) throw Error();
	});
	await check("email authentication", async () => {
		const r = await get(api + "/auth/v1/settings", {
			headers: { apikey: key },
		});
		const a = await r.json();
		if (
			!r.ok ||
			!a.external?.email ||
			a.mailer_autoconfirm !== false ||
			a.disable_signup !== false
		)
			throw Error();
	});
	await check("metadata access control", async () => {
		if (
			(
				await get(api + "/functions/v1/metadata-lookup", {
					method: "POST",
					headers: { apikey: key },
				})
			).status !== 401
		)
			throw Error();
	});
	await check("database health", () => {
		const state = query("health.sql")[0];
		if (!state.private || Number(state.protected_tables) !== 6)
			issues.push("private access settings");
		if (Number(state.missing)) issues.push("missing private cover");
		if (Number(state.orphans)) issues.push("unreferenced cover over 24h");
	});
	await check("provider report", () => {
		const rows = query("provider-usage.sql");
		for (const name of ["hardcover", "google"]) {
			const row = rows.find((x) => x.provider === name);
			if (!row) throw Error();
			report[name] = [row.last_minute, row.last_day];
			if (row.status !== "ok") issues.push(name + " usage " + row.status);
		}
	});
	await check("function logs", () => {
		const events = supa(
			"logs",
			remote,
			"--output-format",
			"json",
			"--service",
			"function-edge",
			"--since",
			"35m",
			"--limit",
			"1000",
		);
		issues.push(...logIssues(events));
	});
	const last = existsSync("state.json") ? JSON.parse(read("state.json")) : [];
	const change = transition(last, issues);
	if (change && process.argv[2] === "run") {
		try {
			notify(change);
			write("state.json", JSON.stringify(issues));
			report.email = change.kind;
		} catch {
			issues.push("alert delivery failed");
		}
	}
	log({ ...report, issues });
	console.log(JSON.stringify({ ...report, issues }));
	if (issues.length) process.exitCode = 1;
}
try {
	const action = process.argv[2];
	if (action === "test-email") {
		notify({
			kind: "Test",
			lines: [
				"This is a one-time test of Folio monitoring. No incident has been detected by this test.",
			],
		});
		log({ email: "Test accepted by relay" });
		console.log("Test accepted by relay");
	} else if (action === "verify") {
		const files = readdirSync(folder).filter((x) =>
			/^\d{4}-\d\d-\d\d\.folio$/.test(x),
		);
		const k = Buffer.from(secret("archive"), "hex");
		if (!files.length) throw Error();
		for (const f of files) open(readFileSync(join(folder, f)), k, ref);
		console.log("Verified encrypted archives:", files.length);
	} else if (action === "backup" || action === "drill") {
		console.log(await backup());
	} else if (action === "run" || action === "check") await run();
	else throw Error();
} catch {
	log({
		issues: [
			"operation failed: " +
				(["test-email", "verify", "backup", "check", "run"].includes(
					process.argv[2],
				)
					? process.argv[2]
					: "unknown"),
		],
	});
	console.error("Operation failed. No private details logged.");
	process.exitCode = 1;
}
