// Run against Folio's local production preview and local Supabase only.
// Requires Chrome, Playwright and axe-core. No real email is sent.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const { chromium } = await import(
	process.env.PLAYWRIGHT_MODULE || "playwright"
);
const local = JSON.parse(
	execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }),
);
const origin = "http://127.0.0.1:4173";
assert.equal(new URL(local.API_URL).hostname, "127.0.0.1");
const admin = createClient(local.API_URL, local.SERVICE_ROLE_KEY);
const email = crypto.randomUUID() + "@example.com";
const password = crypto.randomUUID();
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
	serviceWorkers: "block",
	reducedMotion: "no-preference",
});
page.setDefaultTimeout(10000);
const sizes = [
	[320, 568],
	[360, 800],
	[375, 812],
	[393, 873],
	[412, 915],
	[768, 1024],
	[873, 393],
	[1023, 768],
	[1024, 768],
	[1440, 900],
	[1920, 1080],
];
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const field = (name) => page.locator('input[name="' + name + '"]');
const text = (value) => page.getByText(value, { exact: true });
const signIn = async (secret) => {
	await field("email").fill(email);
	await field("password").fill(secret);
	await click("Sign in");
	await text("Account and privacy").waitFor();
};
const change = async (next) => {
	await field("next").fill(next);
	await field("confirm").fill(next);
	await click("Save password");
};
const errors = [];
page.on("pageerror", (e) => errors.push(e.name));
await page.route("**/*", (r) =>
	[origin, new URL(local.API_URL).origin].includes(
		new URL(r.request().url()).origin,
	)
		? r.continue()
		: r.abort(),
);
let id;
let checks = 0;
async function matrix(label) {
	if (process.env.AXE_PATH && !(await page.evaluate(() => !!window.axe)))
		await page.addScriptTag({ path: process.env.AXE_PATH });
	for (const theme of ["light", "dark"]) {
		await page.emulateMedia({ colorScheme: theme });
		await page.waitForFunction(
			(t) => document.documentElement.dataset.theme === t,
			theme,
		);
		for (const [width, height] of sizes) {
			await page.setViewportSize({ width, height });
			for (const scale of [100, 200]) {
				const issues = await page.evaluate(async (scale) => {
					document.documentElement.style.fontSize = scale + "%";
					await document.fonts.ready;
					await new Promise(requestAnimationFrame);
					const problems = [];
					if (document.documentElement.scrollWidth > innerWidth)
						problems.push("overflow");
					for (const e of document.querySelectorAll(
						"main button,main input,main a,main summary",
					)) {
						if (!e.offsetWidth) continue;
						const box = e.getBoundingClientRect();
						if (
							box.left < -1 ||
							box.right > innerWidth + 1 ||
							box.width < 44 ||
							box.height < 44
						)
							problems.push(e.tagName);
					}
					if (window.axe && scale === 100) {
						const result = await window.axe.run(document, {
							runOnly: {
								type: "tag",
								values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
							},
						});
						problems.push(
							...result.violations.map((v) => [
								v.id,
								v.nodes[0].target,
								v.nodes[0].failureSummary,
							]),
						);
					}
					return problems;
				}, scale);
				assert.deepEqual(
					issues,
					[],
					[label, theme, width, scale, issues].join(" "),
				);
				checks++;
			}
		}
	}
	await page.evaluate(() => (document.documentElement.style.fontSize = "100%"));
	console.log(label, checks);
}
try {
	const created = await admin.auth.admin.createUser({
		email,
		password,
		email_confirm: true,
	});
	if (created.error) throw created.error;
	id = created.data.user.id;
	await page.goto(origin + "/settings?error=access_denied");
	await page.getByRole("alert").waitFor();
	await click("Create account");
	assert(await field("email").evaluate((e) => document.activeElement === e));
	assert.equal(await field("password").getAttribute("minlength"), "8");
	await field("password").fill("temporary");
	await click("Already have an account? Sign in");
	assert.equal(await field("password").inputValue(), "");
	await click("Forgot password?");
	await click("Back to sign in");
	await signIn(password);
	const appearance = page.locator(
		'section[aria-labelledby="appearance-heading"]',
	);
	for (const name of ["Dark", "Light", "System"]) {
		const choice = appearance.getByRole("button", { name: name + " Theme" });
		await choice.click();
		assert.equal(await choice.getAttribute("aria-pressed"), "true");
	}
	await click("Refresh collection");
	await matrix("Settings");
	for (const summary of [
		"Where your data is stored",
		"Change password",
		"Export collection",
		"Import collection",
		"What’s available offline?",
	])
		await text(summary).click();
	await field("current").fill(password);
	await field("next").fill(password);
	await field("confirm").fill(password + "x");
	await click("Save password");
	await page.getByText(/New passwords don’t match/).waitFor();
	assert(await field("confirm").evaluate((e) => document.activeElement === e));
	const upload = (name, content) =>
		page.locator('input[type="file"]').setInputFiles({
			name,
			mimeType: "text/plain",
			buffer: Buffer.from(content),
		});
	await upload("sample.csv", "title,notes\nSample book,Private note");
	await text("Review import").waitFor();
	await matrix("Settings with import preview and password error");
	await click("Cancel import");
	await upload(
		"sample.json",
		JSON.stringify([{ title: "Sample book", notes: "Private note" }]),
	);
	await click("Import reviewed records");
	await text("Imported 1 record.").waitFor();
	await upload("duplicate.csv", "title,notes\nSample book,Private note");
	await text("Review import").waitFor();
	assert(
		await page
			.getByRole("button", { name: "Import reviewed records" })
			.isDisabled(),
	);
	await click("Cancel import");
	for (const format of ["CSV", "JSON"]) {
		const pending = page.waitForEvent("download");
		await click("Export " + format);
		const file = await pending;
		assert(
			(await readFile(await file.path(), "utf8")).includes("Private note"),
		);
		await file.delete();
	}
	// A rejected mutation must lock the session and skip the success reload.
	for (const status of [401, 403]) {
		let reloads = 0;
		const countReload = (request) => {
			if (new URL(request.url()).pathname === "/rest/v1/books") reloads++;
		};
		await upload(
			"blocked.json",
			JSON.stringify([{ title: "Rejected import" }]),
		);
		await page.route(
			"**/rest/v1/rpc/import_collection",
			(route) =>
				route.fulfill({ status, json: { message: "Session expired" } }),
			{ times: 1 },
		);
		page.on("request", countReload);
		await click("Import reviewed records");
		await text("Sign in again").waitFor();
		await field("password").fill(password);
		page.off("request", countReload);
		assert.equal(reloads, 0, "Rejected import triggered a success reload");
		assert.equal(await text("Imported 1 record.").count(), 0);
		await click("Sign in");
		await text("Account and privacy").waitFor();
		await text("Import collection").click();
	}
	await text("Change password").click();
	await field("current").fill(password);
	const changed = crypto.randomUUID();
	await change(changed);
	await text("Password changed.").waitFor();
	await click("Sign out");
	await signIn(changed);
	await click("Sign out");
	await text("Sign in to Folio").waitFor();
	const link = await admin.auth.admin.generateLink({ type: "recovery", email });
	if (link.error) throw link.error;
	const url = new URL(link.data.properties.action_link);
	assert.equal(url.origin, new URL(local.API_URL).origin);
	const response = await fetch(url, { redirect: "manual" });
	const fragment = new URL(response.headers.get("location")).hash;
	assert(
		fragment.includes("access_token="),
		"Expected a local recovery session",
	);
	await page.goto(origin + "/settings?recovery=1" + fragment);
	await text("Choose a new password").waitFor();
	await matrix("Recovery");
	const recovered = crypto.randomUUID();
	await change(recovered);
	await text("Account and privacy").waitFor();
	await click("Sign out");
	await signIn(recovered);
	await click("Sign out");
	await text("Sign in to Folio").waitFor();
	assert.deepEqual(errors, []);
	console.log(
		"Local account, import/export, password change and recovery passed.",
	);
} finally {
	await browser.close();
	if (id) assert.equal((await admin.auth.admin.deleteUser(id)).error, null);
}
