// Local-only end-to-end check for M9 Delete account.
// Requires the production preview on 4173, local Supabase, and:
//   supabase functions serve --env-file supabase/functions/.env.local
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const { chromium } = await import(
	process.env.PLAYWRIGHT_MODULE || "playwright"
);
const local = JSON.parse(
	execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }),
);
const origin = "http://127.0.0.1:4173";
const apiOrigin = new URL(local.API_URL).origin;
assert.equal(new URL(apiOrigin).hostname, "127.0.0.1");
const admin = createClient(local.API_URL, local.SERVICE_ROLE_KEY);
const email = crypto.randomUUID() + "@example.com";
const password = crypto.randomUUID();
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
	serviceWorkers: "block",
	viewport: { width: 412, height: 915 },
});
const page = await context.newPage();
page.setDefaultTimeout(10000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.name));
await page.route("**/*", (route) =>
	[origin, apiOrigin].includes(new URL(route.request().url()).origin)
		? route.continue()
		: route.abort(),
);
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const text = (value) => page.getByText(value, { exact: true });
let id;
// Cross the Storage listing boundary with actual private objects.
const covers = Array.from({ length: 101 }, () => crypto.randomUUID() + ".png");
const coverPathBase = covers[0];
const png = Buffer.from(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
	"base64",
);
try {
	const created = await admin.auth.admin.createUser({
		email,
		password,
		email_confirm: true,
	});
	if (created.error) throw created.error;
	id = created.data.user.id;
	for (const table of [
		[
			"books",
			{
				user_id: id,
				title: "Delete me",
				cover: { source: "Upload", path: id + "/" + coverPathBase },
			},
		],
		["series_wishes", { user_id: id, title: "Delete series" }],
		[
			"reading_goals",
			{ user_id: id, year: new Date().getFullYear(), target: 5 },
		],
	]) {
		const result = await admin.from(table[0]).insert(table[1]);
		if (result.error) throw result.error;
	}
	const bucket = admin.storage.from("book-covers");
	for (let i = 0; i < covers.length; i += 8) {
		const results = await Promise.all(
			covers
				.slice(i, i + 8)
				.map((name) =>
					bucket.upload(id + "/" + name, png, { contentType: "image/png" }),
				),
		);
		for (const result of results) assert.ifError(result.error);
	}
	const before = await bucket.list(id, { limit: 102 });
	assert.ifError(before.error);
	assert.equal(before.data.length, covers.length);

	await page.goto(origin + "/settings");
	await page.locator('[name="email"]').fill(email);
	await page.locator('[name="password"]').fill(password);
	await click("Sign in");
	await text("Account and privacy").waitFor();
	assert.ok(!(await page.locator("body").innerText()).includes(password));

	// A failed function call reports the server error and keeps the account.
	let failOnce = true;
	await page.route("**/functions/v1/delete-account", (route) => {
		if (!failOnce) return route.continue();
		failOnce = false;
		return route.fulfill({
			status: 503,
			contentType: "application/json",
			body: JSON.stringify({ error: "Temporary deletion outage." }),
		});
	});
	await click("Delete account");
	await page.getByRole("dialog").waitFor();
	await click("Delete account permanently");
	await text("Temporary deletion outage.").waitFor();
	assert.equal(await page.getByRole("dialog").count(), 0);
	assert.ok(!(await admin.auth.admin.getUserById(id)).error);

	// Offline deletion is disabled.
	await context.setOffline(true);
	await page
		.getByText(/You’re offline/)
		.first()
		.waitFor();
	assert.ok(
		await page
			.getByRole("button", { name: "Delete account", exact: true })
			.isDisabled(),
	);
	await context.setOffline(false);
	await page.waitForFunction(() => {
		const button = [...document.querySelectorAll("button")].find(
			(node) => node.textContent?.trim() === "Delete account",
		);
		return button && !button.disabled;
	});

	await click("Delete account");
	const dialog = page.getByRole("dialog");
	await dialog.waitFor();
	assert.ok((await dialog.innerText()).includes(email));
	await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
	assert.equal(await page.getByRole("dialog").count(), 0);
	assert.ok((await admin.auth.admin.getUserById(id)).data.user);

	// A partial result must survive sign-out without keeping a session open.
	await page.route(
		"**/functions/v1/delete-account",
		(route) => route.fulfill({ json: { deleted: true, coversCleared: false } }),
		{ times: 1 },
	);
	await click("Delete account");
	await click("Delete account permanently");
	await text("Sign in to Folio").waitFor();
	const warning = page
		.getByRole("alert")
		.filter({ hasText: "uploaded covers may remain" });
	await warning.waitFor();
	assert.ok((await warning.innerText()).includes(id));
	await page.locator('[name="email"]').fill(email);
	await page.locator('[name="password"]').fill(password);
	await click("Sign in");
	await text("Account and privacy").waitFor();

	await click("Delete account");
	await click("Delete account permanently");
	await text("Sign in to Folio").waitFor();
	assert.equal(await warning.count(), 0);
	const gone = await admin.auth.admin.getUserById(id);
	assert.ok(gone.error || gone.data.user === null, "auth user was deleted");
	for (const table of ["books", "series_wishes", "reading_goals"]) {
		const rows = await admin.from(table).select("*").eq("user_id", id);
		assert.equal(rows.error, null);
		assert.deepEqual(rows.data, [], table + " rows cascade-deleted");
	}
	const stored = await admin.storage.from("book-covers").list(id);
	assert.equal(stored.error, null);
	assert.deepEqual(stored.data, [], "uploaded covers cleared");
	const leaked = await page.evaluate(async (owner) => {
		const names = await caches.keys();
		const cached = await Promise.all(
			names.map(async (name) => {
				const cache = await caches.open(name);
				return (await cache.keys()).map((r) => r.url);
			}),
		);
		const keys = Object.keys(localStorage).filter((key) =>
			localStorage.getItem(key)?.includes(owner),
		);
		const idb = await new Promise((resolve, reject) => {
			const open = indexedDB.open("folio-library");
			open.onerror = () => reject(open.error);
			open.onsuccess = () => {
				const req = open.result
					.transaction("projects")
					.objectStore("projects")
					.getAll();
				req.onsuccess = () => resolve(JSON.stringify(req.result));
				req.onerror = () => reject(req.error);
			};
		});
		return {
			caches: cached.flat().filter((url) => url.includes(owner)),
			keys,
			idb: idb.includes(owner),
		};
	}, id);
	assert.deepEqual(leaked, { caches: [], keys: [], idb: false });
	assert.deepEqual(errors, []);
	console.log(
		"Delete account E2E passed: error handling, offline guard, cancel, delete, cascade, partial-cleanup warning and removal of 101 covers.",
	);
} finally {
	await browser.close();
	if (id) {
		await admin.storage
			.from("book-covers")
			.remove(covers.map((name) => id + "/" + name))
			.catch(() => {});
		await admin.auth.admin.deleteUser(id).catch(() => {});
	}
}
