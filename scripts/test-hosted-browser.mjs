// Build with synthetic public settings. Intercept Auth so this test never sends email.
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { preview } from "vite";
import { buildHosted } from "./build-hosted.mjs";
import { checkPages } from "./check-pages.mjs";
import { hostedConfig } from "./hosted-config.mjs";

const { chromium } = await import(
	process.env.PLAYWRIGHT_MODULE || "playwright"
);
const config = hostedConfig({
	PROJECT_REF: "a".repeat(20),
	PUBLISHABLE_KEY: "sb_publishable_" + "b".repeat(28),
	SITE_URL: "https://folio.example/PersonalLibrary/",
});
const outDir = await mkdtemp(join(tmpdir(), "folio-hosted-"));
let server, browser;
try {
	await buildHosted(config, false, outDir);
	checkPages(config, outDir);
	for (const path of [
		"404.html",
		"library/index.html",
		"library/new/index.html",
		"settings/index.html",
		"discover/index.html",
		"wishlist/index.html",
	]) {
		assert.equal(
			await readFile(join(outDir, path), "utf8"),
			await readFile(join(outDir, "index.html"), "utf8"),
		);
	}
	server = await preview({
		base: config.base,
		build: { outDir },
		preview: { host: "127.0.0.1", port: 4197, strictPort: true },
	});
	const url = "http://127.0.0.1:4197" + config.base;
	browser = await chromium.launch({ channel: "chrome" });
	const page = await browser.newPage();
	page.setDefaultTimeout(10000);
	let googleAuthorize = "";
	await page.route("**/*", (route) => {
		const target = new URL(route.request().url());
		if (target.origin === config.api) {
			if (target.pathname === "/auth/v1/authorize") {
				googleAuthorize = target.toString();
				return route.fulfill({
					contentType: "text/html",
					body: "<!doctype html><title>Google redirect</title>",
				});
			}
			return route.fulfill({ json: {} });
		}
		return target.origin === new URL(url).origin
			? route.continue()
			: route.abort();
	});
	await page.goto(url + "library/");
	const click = (name) =>
		page.getByRole("button", { name, exact: true }).click();
	const googleButton = page.getByRole("button", {
		name: "Continue with Google",
		exact: true,
	});
	await googleButton.waitFor();
	await googleButton.click();
	await page.waitForURL(config.api + "/auth/v1/authorize**");
	const authorize = new URL(googleAuthorize);
	assert.equal(authorize.pathname, "/auth/v1/authorize");
	assert.equal(authorize.searchParams.get("provider"), "google");
	assert.equal(authorize.searchParams.get("redirect_to"), config.site);
	assert.equal(authorize.searchParams.get("prompt"), "select_account");
	await page.goto(url + "library/?error=access_denied");
	await page
		.getByText("Google sign-in was cancelled or access was denied.")
		.waitFor();
	await page.goto(url + "library/");
	for (const [action, path] of [
		["Create account", "signup"],
		["Forgot password?", "recover"],
	]) {
		await click(action);
		await page.locator('[name="email"]').fill("fixture@example.com");
		if (path === "signup")
			await page.locator('[name="password"]').fill("fixture-password");
		const sent = page.waitForRequest((req) =>
			req.url().startsWith(config.api + "/auth/v1/" + path),
		);
		await page.locator('button[type="submit"]').click();
		const req = await sent;
		assert.equal(
			new URL(req.url()).searchParams.get("redirect_to"),
			config.site,
		);
		assert.equal(req.headers().apikey, config.key);
		await page.getByRole("status").waitFor();
		if (path === "signup") await page.reload();
	}
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	await page.context().setOffline(true);
	await page.goto(url + "settings");
	await page.getByText(/Reconnect to continue/).waitFor();
	assert.ok(await googleButton.isDisabled());
	console.log(
		"Hosted Google, confirmation, reset and offline subpath checks passed.",
	);
} finally {
	await browser?.close();
	await server?.close();
	await rm(outDir, { recursive: true, force: true });
}
