import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildHosted } from "./build-hosted.mjs";
import { checkPages } from "./check-pages.mjs";
import { readHostedConfig } from "./hosted-config.mjs";
import { verifyBackend } from "./verify-hosted.mjs";

const config = readHostedConfig();
const repo = "akash-parekh/PersonalLibrary";
if (config.site !== "https://akash-parekh.github.io/PersonalLibrary/")
	throw new Error("Unexpected Pages URL.");
await verifyBackend(config);
await buildHosted(config);
const dir = mkdtempSync(join(tmpdir(), "folio-pages-"));
const git = (...args) =>
	execFileSync(
		"git",
		[
			"-c",
			"credential.helper=",
			"-c",
			"credential.helper=!gh auth git-credential",
			...args,
		],
		{ cwd: dir, encoding: "utf8" },
	);
try {
	checkPages(config, "dist-hosted");
	git(
		"init",
		"--object-format=" +
			execFileSync("git", ["rev-parse", "--show-object-format"], {
				encoding: "utf8",
			}).trim(),
		"-q",
		"-b",
		"gh-pages",
	);
	git("remote", "add", "origin", "https://github.com/" + repo + ".git");
	if (git("ls-remote", "--heads", "origin", "gh-pages").trim()) {
		git("fetch", "--depth=1", "origin", "gh-pages");
		git("switch", "-C", "gh-pages", "FETCH_HEAD");
		if (
			!readFileSync(join(dir, "index.html"), "utf8").includes(
				"<title>Folio</title>",
			)
		)
			throw new Error("Unexpected existing Pages site.");
		git("rm", "-qr", ".");
	}
	cpSync("dist-hosted", dir, { recursive: true });
	git("add", "-f", ".");
	if (git("status", "--porcelain").trim()) {
		git(
			"-c",
			"user.name=Folio deployment",
			"-c",
			"user.email=akash-parekh@users.noreply.github.com",
			"commit",
			"-qm",
			"Publish Folio web build",
		);
		git("push", "origin", "HEAD:refs/heads/gh-pages");
	}
	console.log("Pages revision", git("rev-parse", "HEAD").trim());
} finally {
	rmSync(dir, { recursive: true, force: true });
}
