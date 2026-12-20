import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { readHostedConfig } from "./hosted-config.mjs";

export function deploymentSteps(
	ref,
	[action = "plan", target],
	readSecrets = readFileSync,
) {
	const remote = "--remote=" + ref;
	const migrations = ["db", "push", remote, "--skip-vault"];
	if (action === "plan") return [[...migrations, "--dry-run"]];
	if (action !== "apply" || target !== ref)
		throw new Error("Supply apply and the matching project reference.");
	const file = "supabase/functions/.env.local";
	const secrets = parseEnv(readSecrets(file, "utf8"));
	if (
		Object.keys(secrets).length !== 2 ||
		!secrets.HARDCOVER_API_TOKEN?.trim() ||
		!secrets.GOOGLE_BOOKS_API_KEY?.trim()
	)
		throw new Error(
			"Use a function environment file containing only the two provider credentials.",
		);
	return [
		migrations,
		["secrets", "set", "--env-file", file, remote],
		["functions", "deploy", "metadata-lookup", remote],
		["functions", "deploy", "delete-account", remote],
	];
}
if (import.meta.main) {
	const { ref } = readHostedConfig();
	for (const args of deploymentSteps(ref, process.argv.slice(2)))
		execFileSync("supabase", args, { stdio: "inherit" });
}
