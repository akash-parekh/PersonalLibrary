// Inspect both deliverables, including the native code behind plugin registration.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const outputs = "android/app/build/outputs";
const scanner = "com.capacitorjs.barcodescanner.CapacitorBarcodeScannerPlugin";
assert.ok(
	readdirSync("dist/assets").some(
		(file) =>
			file.endsWith(".js") &&
			readFileSync(join("dist/assets", file)).includes(
				"CapacitorBarcodeScanner",
			),
	),
	"Missing scanner bridge in Android web assets",
);
for (const name of [
	"apk/debug/app-debug.apk",
	"bundle/release/app-release.aab",
]) {
	const path = join(outputs, name);
	const bundle = name.endsWith(".aab");
	const root = bundle ? "base/" : "";
	const entries = execFileSync("unzip", ["-Z1", path], {
		encoding: "utf8",
	}).split("\n");
	const read = (file) =>
		execFileSync("unzip", ["-p", path, file], { maxBuffer: 64 * 1024 * 1024 });
	const assets = root + "assets/";
	const config = JSON.parse(read(assets + "capacitor.config.json"));
	assert.equal(config.appId, "app.folio.personallibrary");
	assert.ok(!config.server?.url);
	assert.ok(
		JSON.parse(read(assets + "capacitor.plugins.json")).some(
			(plugin) => plugin.classpath === scanner,
		),
	);
	const dex = entries.filter((file) =>
		/^(?:base\/dex\/)?classes\d*\.dex$/.test(file),
	);
	assert.ok(
		dex.some((file) =>
			read(file).includes("L" + scanner.replaceAll(".", "/") + ";"),
		),
		name + " missing scanner bytecode",
	);
	assert.ok(
		!entries.some((file) => /(^|\/)\.env(?:\.|$)|storybook-static/.test(file)),
	);
	if (bundle)
		assert.ok(
			!entries.some((file) => /^META-INF\/.*\.(RSA|DSA|EC|SF)$/i.test(file)),
			"Expected an unsigned bundle",
		);
	for (const file of readdirSync("dist", {
		recursive: true,
		withFileTypes: true,
	})) {
		if (!file.isFile()) continue;
		const src = join(file.parentPath, file.name);
		assert.ok(
			read(assets + "public/" + src.slice("dist/".length)).equals(
				readFileSync(src),
			),
			name + " stale web asset " + src,
		);
	}
	console.log(name + " passed native scanner and packaged asset checks.");
}
