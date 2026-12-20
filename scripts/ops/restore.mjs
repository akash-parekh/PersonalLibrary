// Extract only into a new, private folder. No remote writes.

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { open } from "./archive.mjs";

process.umask(0o077);
const [file, output] = process.argv.slice(2);
if (!file || !output)
	throw Error("Supply archive path and a new private destination.");
const { ref } = JSON.parse(
	readFileSync(join(import.meta.dirname, "settings.json")),
);
const key = execFileSync(
	"/usr/bin/security",
	["find-generic-password", "-a", ref, "-s", "app.folio.archive", "-w"],
	{ encoding: "utf8" },
).trim();
const data = open(readFileSync(file), Buffer.from(key, "hex"), ref);
const root = resolve(output);
mkdirSync(root, { mode: 0o700 });
const { schema, objects, ...snapshot } = data;
for (const [i, sql] of schema.entries()) {
	if (!/^\d+$/.test(snapshot.migrations[i]))
		throw Error("Unexpected migration");
	writeFileSync(join(root, snapshot.migrations[i] + ".sql"), sql);
}
const manifest = [];
for (const { content, ...item } of objects) {
	mkdirSync(join(root, "book-covers", item.owner), { recursive: true });
	writeFileSync(
		join(root, "book-covers", item.path),
		Buffer.from(content, "base64"),
	);
	manifest.push(item);
}
writeFileSync(
	join(root, "snapshot.json"),
	JSON.stringify({ ...snapshot, objects: manifest }, null, 2),
);
console.log(
	"Recovered private data and migrations. Restore into an isolated project before use.",
);
