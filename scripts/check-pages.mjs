import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
export function checkPages(config, outDir) {
	const files = readdirSync(outDir, {
		recursive: true,
		withFileTypes: true,
	});
	let configured = false;
	for (const entry of files) {
		if (entry.isDirectory()) continue;
		const path = join(entry.parentPath, entry.name).slice(outDir.length + 1);
		if (
			!entry.isFile() ||
			!/^(?:\.nojekyll|404\.html|(?:(?:library(?:\/new)?|settings|discover|wishlist)\/)?index\.html|sw\.js|assets\/[\w.-]+\.(?:css|js|woff2|svg|webp|png))$/.test(
				path,
			)
		)
			throw new Error("Unexpected file in hosted build.");
		const contents = readFileSync(join(outDir, path));
		if (path.endsWith(".js") && contents.includes("CapacitorBarcodeScanner"))
			throw new Error("Android scanner included in the browser build.");
		if (
			/sb_secret_[A-Za-z0-9_-]{20,}/.test(contents.toString()) ||
			contents.includes("127.0.0.1:54321") ||
			contents.includes("HARDCOVER_API_TOKEN") ||
			contents.includes("GOOGLE_BOOKS_API_KEY")
		)
			throw new Error("Check client build for server or local settings.");
		if (
			contents.includes(config.key) &&
			contents.includes(config.api) &&
			contents.includes(config.site)
		)
			configured = true;
	}
	if (!configured) throw new Error("Missing hosted configuration in output.");
}
