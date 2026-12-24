import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
	new URL("./configure-google.mjs", import.meta.url),
);
const ref = "a".repeat(20);
const secret = "fake-provider-secret";
const web = "web.apps.googleusercontent.com";
const android = "android.apps.googleusercontent.com";
const change = {
	declared: true,
	path: ["auth", "external", "google", "enabled"],
};
function diff(changes = [change], project_ref = ref) {
	return { target: { project_ref }, changes };
}

function run(t, args, responses) {
	const cwd = mkdtempSync(join(tmpdir(), "folio-cli-test-"));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	writeFileSync(
		join(cwd, ".env.hosted.local"),
		[
			"PROJECT_REF=" + ref,
			"PUBLISHABLE_KEY=sb_publishable_" + "b".repeat(28),
			"SITE_URL=https://folio.example/",
		].join("\n"),
	);
	writeFileSync(
		join(cwd, ".env.google.local"),
		[
			"GOOGLE_CLIENT_ID=" + web,
			"GOOGLE_ANDROID_CLIENT_ID=" + android,
			"GOOGLE_CLIENT_SECRET=" + secret,
		].join("\n"),
	);
	// Only this executable is on PATH. Never fall back to the installed CLI.
	writeFileSync(
		join(cwd, "supabase"),
		`#!${process.execPath}
const fs = require("node:fs");
const args = process.argv.slice(2);
const dir = args[args.indexOf("--workdir") + 1];
const config = JSON.parse(fs.readFileSync(dir + "/supabase/config.jsonc"));
const calls = fs.existsSync("calls") ? JSON.parse(fs.readFileSync("calls")) : [];
const response = JSON.parse(process.env.RESPONSES)[calls.length];
calls.push({args, dir, config, secretReceived: process.env.GOOGLE_CLIENT_SECRET === "${secret}"});
fs.writeFileSync("calls", JSON.stringify(calls));
if (!response) {
	console.error(process.env.GOOGLE_CLIENT_SECRET);
	process.exit(1);
}
console.log(JSON.stringify(response));
`,
		{ mode: 0o700 },
	);
	const result = spawnSync(process.execPath, [script, ...args], {
		cwd,
		encoding: "utf8",
		env: { PATH: cwd, RESPONSES: JSON.stringify(responses) },
	});
	const output = result.stdout + result.stderr;
	assert.ok(!output.includes(secret));
	const log = join(cwd, "calls");
	const calls = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")) : [];
	for (const call of calls) {
		assert.equal(existsSync(call.dir), false);
		assert.ok(call.args.includes("--remote=" + ref));
		assert.ok(call.secretReceived);
		assert.deepEqual(call.config.auth, {
			external: {
				google: {
					enabled: true,
					client_id: web + "," + android,
					secret: "env(GOOGLE_CLIENT_SECRET)",
					skip_nonce_check: false,
				},
			},
		});
	}
	return {
		status: result.status,
		output,
		actions: calls.map((c) => c.args[1]),
	};
}

test("Google plan only diffs and keeps credentials out of output", (t) => {
	const result = run(t, ["plan"], [diff()]);
	assert.equal(result.status, 0, result.output);
	assert.deepEqual(result.actions, ["diff"]);
	assert.match(result.output, /enabled/);
});
test("Google apply pushes to the configured project and verifies the result", (t) => {
	const result = run(
		t,
		["apply", ref],
		[diff(), { project_ref: ref }, diff([])],
	);
	assert.equal(result.status, 0, result.output);
	assert.deepEqual(result.actions, ["diff", "push", "diff"]);
});
test("Google apply refuses wrong targets and unrelated settings before push", (t) => {
	const wrong = run(t, ["apply", "other"], []);
	assert.notEqual(wrong.status, 0);
	assert.deepEqual(wrong.actions, []);
	for (const response of [
		diff([], "other"),
		diff([{ declared: true, path: ["auth", "external", "github", "enabled"] }]),
	]) {
		const result = run(t, ["apply", ref], [response]);
		assert.notEqual(result.status, 0);
		assert.deepEqual(result.actions, ["diff"]);
	}
});
test("Google apply reports CLI failures privately and rejects remaining changes", (t) => {
	const failure = run(t, ["apply", ref], [diff(), null]);
	assert.notEqual(failure.status, 0);
	assert.match(failure.output, /Raw output suppressed/);
	const drift = run(t, ["apply", ref], [diff(), { project_ref: ref }, diff()]);
	assert.notEqual(drift.status, 0);
	assert.match(drift.output, /post-deployment check failed/);
});
