import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	devtools: {
		apply: "serve",
	},
	plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
	resolve: {
		tsconfigPaths: true,
	},
});
