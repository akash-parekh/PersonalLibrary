import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
	chmodSync,
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { readHostedConfig } from "../hosted-config.mjs";

process.umask(0o077);
const { ref, site, key, api } = readHostedConfig();
const [target, recipient] = process.argv.slice(2);
if (ref !== target || !/^\S+@\S+\.\S+$/.test(recipient))
	throw Error("Supply the intended project and alert address.");
const {
	BREVO_SMTP_LOGIN: login,
	BREVO_SMTP_KEY: password,
	BREVO_SENDER_EMAIL: sender,
} = parseEnv(readFileSync(".env.smtp.local", "utf8"));
if (!login || !sender || !password) throw Error("Brevo settings required");
const home = homedir();
const dir = join(home, "Library/Application Support/FolioOps");
const folder = join(home, "Folio Backups");
const label = "app.folio.personallibrary.ops";
const plist = join(home, "Library/LaunchAgents", label + ".plist");
const config = join(dir, "settings.json");
if (existsSync(config) && JSON.parse(readFileSync(config)).ref !== ref)
	throw Error("Different project already installed");
if (existsSync(plist) && !existsSync(config))
	throw Error("Unexpected existing agent");
function store(name, value) {
	const service = "app.folio." + name;
	const get = () =>
		spawnSync(
			"/usr/bin/security",
			["find-generic-password", "-a", ref, "-s", service, "-w"],
			{ encoding: "utf8" },
		);
	const saved = get();
	if (
		saved.status === 0 &&
		(name === "archive" || saved.stdout.trim() === value)
	)
		return;
	if (saved.status !== 0 && saved.status !== 44)
		throw Error("Keychain unavailable");
	if (
		name === "archive" &&
		existsSync(folder) &&
		readdirSync(folder).some((x) => x.endsWith(".folio"))
	)
		throw Error("Restore original Keychain item first");
	if (!/^[A-Za-z0-9+/=]+$/.test(value)) throw Error("Unexpected key format");
	const command =
		"add-generic-password -U -a " +
		ref +
		" -s " +
		service +
		" -w " +
		value +
		"\n";
	const result = spawnSync("/usr/bin/security", ["-i"], {
		input: command,
		encoding: "utf8",
	});
	if (result.status !== 0 || get().stdout.trim() !== value)
		throw Error("Could not save " + name + " to Keychain");
}
mkdirSync(join(dir, "schema"), { recursive: true, mode: 0o700 });
mkdirSync(folder, { recursive: true, mode: 0o700 });
mkdirSync(join(home, "Library/LaunchAgents"), { recursive: true });
chmodSync(dir, 0o700);
chmodSync(folder, 0o700);
store("archive", randomBytes(32).toString("hex"));
store("brevo", Buffer.from(password).toString("base64"));
const migrations = [];
for (const file of readdirSync("supabase/migrations").sort()) {
	const version = file.match(/^(\d+)_.*\.sql$/)?.[1];
	if (!version) continue;
	migrations.push(version);
	copyFileSync(
		"supabase/migrations/" + file,
		join(dir, "schema", version + ".sql"),
	);
}
for (const file of [
	"run.mjs",
	"archive.mjs",
	"snapshot.sql",
	"health.sql",
	"notify.py",
	"restore.mjs",
])
	copyFileSync("scripts/ops/" + file, join(dir, file));
copyFileSync(
	"supabase/ops/provider-usage.sql",
	join(dir, "provider-usage.sql"),
);
writeFileSync(
	config,
	JSON.stringify({
		ref,
		key,
		api,
		site,
		login,
		sender,
		recipient,
		folder,
		migrations,
	}),
	{ mode: 0o600 },
);
const spec = {
	Label: label,
	ProgramArguments: ["/opt/homebrew/bin/node", join(dir, "run.mjs"), "run"],
	WorkingDirectory: dir,
	RunAtLoad: true,
	StartCalendarInterval: [{ Minute: 0 }, { Minute: 30 }],
	EnvironmentVariables: {
		PATH: "/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin",
		HOME: home,
	},
	ProcessType: "Background",
	Umask: 63,
};
execFileSync("/usr/bin/plutil", ["-convert", "xml1", "-o", plist, "-"], {
	input: JSON.stringify(spec),
});
console.log(
	"Installed Folio files and LaunchAgent definition. Load it after verifying the first backup.",
);
