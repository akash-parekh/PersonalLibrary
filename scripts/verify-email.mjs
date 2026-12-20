// Read-only audit. Never print SMTP credentials, recipient addresses or Auth links.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readHostedConfig } from "./hosted-config.mjs";

const { ref, site, api, key } = readHostedConfig();
const response = await fetch(api + "/auth/v1/settings", {
	headers: { apikey: key },
	redirect: "error",
	signal: AbortSignal.timeout(15000),
});
if (!response.ok) throw new Error("Cannot read hosted Auth settings.");
const settings = await response.json();
if (
	!settings.external?.email ||
	settings.disable_signup !== false ||
	settings.mailer_autoconfirm !== false
)
	throw new Error("Check email signup and confirmation settings.");

// CLI diff omits unset fields. Compare both values to distinguish disabled from unsupported.
const dir = mkdtempSync(join(tmpdir(), "folio-email-audit-"));
try {
	mkdirSync(join(dir, "supabase"));
	function compare(enabled) {
		const smtp = {
			enabled,
			host: "smtp.example.invalid",
			port: 587,
			user: "example",
			pass: "placeholder",
			admin_email: "test@example.invalid",
			sender_name: "Folio",
		};
		const config = {
			project_id: "folio-email-audit",
			auth: {
				site_url: site,
				additional_redirect_urls: [site],
				email: { smtp },
			},
		};
		writeFileSync(
			join(dir, "supabase", "config.jsonc"),
			JSON.stringify(config),
		);
		const diff = JSON.parse(
			execFileSync(
				"supabase",
				["config", "diff", "--workdir", dir, "--remote=" + ref],
				{ encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
			),
		);
		if (diff.target.project_ref !== ref)
			throw new Error("Unexpected audit target.");
		let remoteEnabled;
		for (const entry of diff.changes) {
			const path = entry.path.join(".");
			if (
				entry.declared &&
				["auth.site_url", "auth.additional_redirect_urls"].includes(path)
			)
				throw new Error("Unexpected Auth redirect settings.");
			if (
				path === "auth.email.smtp.enabled" &&
				typeof entry.remote === "boolean"
			)
				remoteEnabled = entry.remote;
		}
		return remoteEnabled;
	}

	const enabled = compare(true) ?? compare(false);
	if (enabled === undefined) throw new Error("Unable to verify the SMTP flag.");
	console.log("Email signup, confirmation and site redirects verified.");
	console.log(
		"Custom SMTP is " +
			(enabled ? "enabled." : "disabled.") +
			" This audit sends no email.",
	);
	if (!enabled && process.argv.includes("--require-smtp")) process.exitCode = 1;
} finally {
	rmSync(dir, { recursive: true, force: true });
}
