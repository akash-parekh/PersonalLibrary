// Change only the hosted Auth Google provider block. Never log provider secrets.
import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { readHostedConfig } from "./hosted-config.mjs";

const { ref } = readHostedConfig();
const [mode = "plan", target] = process.argv.slice(2);
if (!["plan", "apply"].includes(mode) || (mode === "apply" && target !== ref))
	throw new Error("To apply, supply the configured project reference.");
const values = parseEnv(readFileSync(".env.google.local", "utf8"));
const {
	GOOGLE_CLIENT_ID: clientId,
	GOOGLE_CLIENT_SECRET: secret,
	GOOGLE_ANDROID_CLIENT_ID: androidClientId,
} = values;
const androidId = androidClientId?.trim() || "";
const googleClientPattern = /^[0-9a-zA-Z_-]+\.apps\.googleusercontent\.com$/;
if (
	Object.keys(values).some(
		(name) =>
			![
				"GOOGLE_CLIENT_ID",
				"GOOGLE_CLIENT_SECRET",
				"GOOGLE_ANDROID_CLIENT_ID",
			].includes(name),
	) ||
	!googleClientPattern.test(clientId ?? "") ||
	!secret ||
	/\s/.test(secret) ||
	(androidId && !googleClientPattern.test(androidId))
)
	throw new Error(
		"Fill in GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and optionally GOOGLE_ANDROID_CLIENT_ID in .env.google.local.",
	);
const dir = mkdtempSync(join(tmpdir(), "folio-google-"));
try {
	mkdirSync(join(dir, "supabase"));
	const google = {
		enabled: true,
		client_id: [clientId, androidId].filter(Boolean).join(","),
		secret: "env(GOOGLE_CLIENT_SECRET)",
		skip_nonce_check: false,
	};
	writeFileSync(
		join(dir, "supabase", "config.jsonc"),
		JSON.stringify({
			project_id: "folio-google",
			auth: { external: { google } },
		}),
		{ mode: 0o600 },
	);
	function cli(action) {
		const result = spawnSync(
			"supabase",
			[
				"config",
				action,
				"--workdir",
				dir,
				"--remote=" + ref,
				"--output-format",
				"json",
				...(action === "push" ? ["--yes"] : []),
			],
			{
				encoding: "utf8",
				env: { ...process.env, GOOGLE_CLIENT_SECRET: secret },
			},
		);
		if (result.status !== 0)
			throw new Error(
				"Supabase config " +
					action +
					" failed. Raw output suppressed for privacy.",
			);
		try {
			return JSON.parse(result.stdout);
		} catch {
			throw new Error(
				"Unexpected CLI response. Verify the project settings before retrying.",
			);
		}
	}
	function changes() {
		const diff = cli("diff");
		if (diff.target?.project_ref !== ref) throw new Error("Unexpected target.");
		const declared = diff.changes.filter((c) => c.declared);
		if (
			declared.some(
				(c) =>
					c.path.length !== 4 ||
					c.path.slice(0, 3).join(".") !== "auth.external.google" ||
					!Object.hasOwn(google, c.path[3]),
			)
		)
			throw new Error("Unexpected settings outside the Google provider.");
		return declared.map((c) => c.path[3]);
	}
	console.log(
		"Project",
		ref,
		"Google provider fields with visible differences",
		changes(),
	);
	if (mode === "apply") {
		const result = cli("push");
		if (result.project_ref !== ref || changes().length)
			throw new Error(
				"Verify the Google provider manually. The post-deployment check failed.",
			);
		console.log("Google provider settings match. Test a live Google sign-in.");
	}
} finally {
	rmSync(dir, { recursive: true, force: true });
}
