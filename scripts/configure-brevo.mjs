// Change only the hosted Auth SMTP block. Never log CLI output with sender details.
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
const values = parseEnv(readFileSync(".env.smtp.local", "utf8"));
const {
	BREVO_SMTP_LOGIN: login,
	BREVO_SMTP_KEY: key,
	BREVO_SENDER_EMAIL: sender,
} = values;
const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (
	!email.test(login ?? "") ||
	!email.test(sender ?? "") ||
	!key ||
	/\s/.test(key)
)
	throw new Error(
		"Fill in the SMTP login, SMTP key and verified sender in .env.smtp.local.",
	);
const dir = mkdtempSync(join(tmpdir(), "folio-brevo-"));
try {
	mkdirSync(join(dir, "supabase"));
	const smtp = {
		enabled: true,
		host: "smtp-relay.brevo.com",
		port: 587,
		user: login,
		admin_email: sender,
		sender_name: "Folio",
		pass: "env(BREVO_SMTP_KEY)",
	};
	writeFileSync(
		join(dir, "supabase", "config.jsonc"),
		JSON.stringify({ project_id: "folio-brevo", auth: { email: { smtp } } }),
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
			{ encoding: "utf8", env: { ...process.env, BREVO_SMTP_KEY: key } },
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
					c.path.slice(0, 3).join(".") !== "auth.email.smtp" ||
					!Object.hasOwn(smtp, c.path[3]),
			)
		)
			throw new Error("Unexpected settings outside SMTP.");
		return declared.map((c) => c.path[3]);
	}
	console.log(
		"Project",
		ref,
		"SMTP fields with visible differences",
		changes(),
	);
	if (mode === "apply") {
		const result = cli("push");
		if (result.project_ref !== ref || changes().length)
			throw new Error(
				"Verify the SMTP configuration manually. The post-deployment check failed.",
			);
		console.log(
			"Brevo settings match. Verify the password by testing live delivery.",
		);
	}
} finally {
	rmSync(dir, { recursive: true, force: true });
}
