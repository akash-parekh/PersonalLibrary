// Run with Node 22.13+ and Playwright Chrome. No network or real accounts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const { chromium } = await import(
	process.env.PLAYWRIGHT_MODULE || "playwright"
);
const source = stripTypeScriptTypes(
	readFileSync("src/offline/snapshot.ts", "utf8"),
).replace("import.meta.env.VITE_SUPABASE_URL", JSON.stringify("fixture"));
const browser = await chromium.launch({ channel: "chrome" });
try {
	for (const healthy of [true, false]) {
		const page = await browser.newPage();
		await page.route("https://fixture.invalid/**", (route) =>
			route.fulfill({
				contentType: "text/html",
				body: "<title>Upgrade</title>",
			}),
		);
		await page.goto("https://fixture.invalid/");
		const result = await page.evaluate(
			async ({ source, healthy }) => {
				const snapshot = { books: [], wishes: [], archived: [], syncedAt: 123 };
				await new Promise((resolve, reject) => {
					const q = indexedDB.open("folio-library", 1);
					q.onupgradeneeded = () => {
						if (!healthy) return;
						const store = q.result.createObjectStore("projects");
						store.put({ version: 1, owner: "A", snapshot }, "fixture");
						store.put(new Blob(["cover"]), ["fixture", "key"]);
					};
					q.onerror = () => reject(q.error);
					q.onsuccess = () => {
						q.result.close();
						resolve();
					};
				});
				const api = await import(
					URL.createObjectURL(new Blob([source], { type: "text/javascript" }))
				);
				await api.selectOwner("A");
				const before = await api.readSnapshot("A");
				const cover = await api.cachedCover("A", "key", async () => null);
				const saved = await api.saveSnapshot("A", {
					...snapshot,
					syncedAt: 456,
				});
				return [
					before?.syncedAt ?? null,
					(await cover?.text()) ?? null,
					saved,
					(await api.readSnapshot("A"))?.syncedAt,
					!!(await api.readSnapshot("B")),
				];
			},
			{ source, healthy },
		);
		assert.deepEqual(result, [
			healthy ? 123 : null,
			healthy ? "cover" : null,
			true,
			456,
			false,
		]);
		await page.close();
	}
	console.log(
		"Healthy and missing-store upgrades, snapshot persistence and isolation passed.",
	);
} finally {
	await browser.close();
}
