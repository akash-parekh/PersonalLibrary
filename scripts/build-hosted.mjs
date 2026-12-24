import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { build } from "vite";
import { readHostedConfig } from "./hosted-config.mjs";

export async function buildHosted(
	config,
	native = false,
	outDir = native ? "dist" : "dist-hosted",
) {
	if (native && !config.googleClientId)
		throw new Error("Hosted Android builds require GOOGLE_WEB_CLIENT_ID.");
	await build({
		mode: "hosted",
		envDir: false,
		envPrefix: [],
		base: native ? "/" : config.base,
		define: {
			"import.meta.env.FOLIO_BROWSER_ONLY": JSON.stringify(!native),
			"import.meta.env.VITE_SUPABASE_URL": JSON.stringify(config.api),
			"import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
				config.key,
			),
			"import.meta.env.VITE_SITE_URL": JSON.stringify(config.site),
			"import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID": JSON.stringify(
				config.googleClientId ?? "",
			),
		},
		build: {
			outDir,
			rolldownOptions: {
				output: {
					codeSplitting: {
						groups: [{ name: "supabase", test: /node_modules\/@supabase\// }],
					},
				},
			},
		},
	});
	if (!native) {
		// Pages serves directories directly. Dynamic book URLs bootstrap through its custom 404.
		const index = join(outDir, "index.html");
		await writeFile(join(outDir, ".nojekyll"), "");
		await copyFile(index, join(outDir, "404.html"));
		for (const route of [
			"library",
			"library/new",
			"settings",
			"discover",
			"wishlist",
		]) {
			const folder = join(outDir, route);
			await mkdir(folder, { recursive: true });
			await copyFile(index, join(folder, "index.html"));
		}
	}
}
if (import.meta.main)
	await buildHosted(readHostedConfig(), process.argv.includes("--android"));
