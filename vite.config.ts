import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	devtools: {
		apply: "serve",
	},
	plugins: [
		react(),
		babel({ presets: [reactCompilerPreset()] }),
		{
			name: "folio-offline-shell",
			apply: "build",
			enforce: "post",
			generateBundle(_, bundle) {
				const files = Object.keys(bundle)
					.filter(
						(path) =>
							path === "index.html" ||
							/^assets\/.*\.(js|css|woff2|svg|png|webp)$/.test(path),
					)
					.sort();
				// Storybook also invokes Vite with a separate iframe entry.
				if (!files.includes("index.html")) return;
				const manifest = JSON.stringify(files.map((path) => "/" + path));
				const worker = readFileSync(
					new URL("./src/offline/worker.js", import.meta.url),
					"utf8",
				);
				const html = bundle["index.html"];
				const version = createHash("sha256")
					.update(worker)
					.update(manifest)
					.update(html.type === "asset" ? html.source : "")
					.digest("hex");
				this.emitFile({
					type: "asset",
					fileName: "sw.js",
					source: worker
						.replace("__FILES__", manifest)
						.replace("__VERSION__", JSON.stringify(version)),
				});
			},
		},
	],
	resolve: {
		tsconfigPaths: true,
	},
});
