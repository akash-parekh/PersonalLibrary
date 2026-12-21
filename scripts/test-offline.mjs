// Requires a local production preview on 4173, Supabase, Playwright and Chrome.
const { chromium } = await import(
	process.env.PLAYWRIGHT_MODULE || "playwright"
);

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const s = JSON.parse(
	execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }),
);
assert.equal(new URL(s.API_URL).hostname, "127.0.0.1");
const admin = createClient(s.API_URL, s.SERVICE_ROLE_KEY);
const email = crypto.randomUUID() + "@example.com",
	password = crypto.randomUUID();
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
	viewport: { width: 320, height: 900 },
});
context.setDefaultTimeout(12000);
const p = await context.newPage();
const ids = [];
async function account(email) {
	const {
		data: { user },
		error,
	} = await admin.auth.admin.createUser({
		email,
		password,
		email_confirm: true,
	});
	if (error) throw error;
	ids.push(user.id);
	return user;
}
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const fits = async () =>
	assert.ok(
		await p.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth + 1,
		),
	);
const axe = async () => {
	await fits();
	if (!process.env.AXE_PATH) return;
	await p.addScriptTag({ path: process.env.AXE_PATH });
	const errors = await p.evaluate(async () =>
		(await window.axe.run()).violations.map((v) => [
			v.id,
			v.nodes.map((n) => n.target),
		]),
	);
	assert.deepEqual(errors, []);
};
const fill = (name, value) => p.locator("[name=" + name + "]").fill(value);
const go = async (path) => p.goto("http://127.0.0.1:4173/" + path);
const wait = (text) => p.getByText(text, { exact: true }).first().waitFor();
const second = crypto.randomUUID() + "@example.com";

const online = async (value) => context.setOffline(!value);
const sign = async (email) => {
	await fill("email", email);
	await fill("password", password);
	await click("Sign in");
};
const db = async () =>
	p.evaluate(
		async () =>
			new Promise((resolve, reject) => {
				const req = indexedDB.open("folio-library");
				req.onsuccess = () => {
					const r = req.result
						.transaction("projects")
						.objectStore("projects")
						.getAll();
					r.onsuccess = () =>
						resolve(
							r.result
								.filter(
									(x) => !(x instanceof Blob) || !r.result.some((y) => y.owner),
								)
								.map((x) => [x.owner, x.snapshot?.books.map((y) => y.title)]),
						);
					req.result.close();
				};
				req.onerror = reject;
			}),
	);
const check = async (promise) => {
	const { data, error } = await promise;
	assert.equal(error, null);
	return data;
};
const ready = async () => wait("Offline browsing is ready on this device.");
const off = async () =>
	p
		.getByText(/You’re offline/)
		.first()
		.waitFor();
const enabled = async () =>
	p.waitForFunction(() =>
		[...document.querySelectorAll("button")].some(
			(x) => x.innerText === "Refresh collection" && !x.disabled,
		),
	);
const errors = [];
p.on("pageerror", (err) => errors.push(err.message));
try {
	const user = await account(email);
	const b = await account(second);
	const path = user.id + "/" + crypto.randomUUID() + ".png";
	await p.route("**/object/**/book-covers/**", (route) =>
		route.fulfill({
			contentType: "image/png",
			body: Buffer.from(
				"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
				"base64",
			),
		}),
	);
	const checkCover = () =>
		p.waitForFunction(() =>
			[...document.images].some(
				(i) => i.src.startsWith("blob:") && i.naturalWidth === 1,
			),
		);
	const [item] = await check(
		admin
			.from("books")
			.insert([
				{
					user_id: user.id,
					title: "Cached book",
					cover: { source: "Upload", path },
					notes: "remember me",
				},
				{
					user_id: user.id,
					title: "Hidden book",
					notes: "",
					archived_at: new Date().toISOString(),
				},
			])
			.select()
			.order("title"),
	);
	await check(
		admin
			.from("series_wishes")
			.insert({ user_id: user.id, title: "Private series" }),
	);
	await go("settings");
	await sign(email);
	await ready();
	await axe();
	assert.deepEqual(await db(), [[user.id, ["Cached book"]]]);
	await p.waitForFunction(() => navigator.serviceWorker.controller);
	await go("");
	await click("Set reading goal");
	await fill("target", "12");
	await click("Save goal");
	await wait("0 of 12 books finished");
	await go("library/" + item.id);
	await checkCover();
	await go("discover");
	await wait("Top rated");
	const firstPick = p.locator("article h3").first();
	await firstPick.waitFor();
	const savedTitle = await firstPick.innerText();
	await fill("catalogue-query", "Farseer Trilogy");
	await p.getByText("Save a series to Wishlist").click();
	await click("Save series");
	await p.getByText(/Already on your/).waitFor();
	await p.getByLabel("Series name").fill(" farseer   trilogy ");
	assert.equal(await p.getByRole("button", { name: "Save series" }).count(), 0);
	await click("Back to recommendations");
	await wait("Top rated");
	await p.route(
		"https://openlibrary.org/search.json*",
		(route) => route.fulfill({ json: { docs: [] } }),
		{ times: 1 },
	);
	await click("Refresh ratings");
	await wait("Couldn’t refresh. Showing saved ratings.");
	assert.equal(await firstPick.innerText(), savedTitle);
	await axe();
	await online(false);
	await off();
	await go("");
	await wait("0 of 12 books finished");
	assert.ok(await p.getByRole("button", { name: "Edit goal" }).isDisabled());
	await go("discover");
	await wait("Top rated");
	await wait("Offline · Showing saved ratings.");
	assert.equal(await firstPick.innerText(), savedTitle);
	console.log("Ratings refresh fallback and offline reload passed");
	assert.ok(
		await p.getByRole("button", { name: "Search", exact: true }).isDisabled(),
	);
	await go("library/" + item.id);
	await wait("remember me");
	await checkCover();
	await off();
	assert.ok(
		await p
			.getByRole("button", { name: "Change ownership for Cached book" })
			.isDisabled(),
	);
	await axe();
	await go("wishlist");
	const seriesToggle = p.getByRole("button", { name: /^Series \(2\)$/ });
	await seriesToggle.click();
	await off();
	await p.getByLabel("Priority for Private series").waitFor();
	await p.getByLabel("Priority for Farseer Trilogy").waitFor();
	assert.ok(await p.getByText("Add series", { exact: true }).isDisabled());
	await go("library");
	await wait("Cached book");
	assert.ok(!(await p.locator("main").innerText()).includes("Hidden book"));
	await go("settings");
	await wait("Archived books (1)");
	assert.ok(
		await p.getByRole("button", { name: "Restore Hidden book" }).isDisabled(),
	);
	await fits();
	console.log("Offline deep links, private notes, archive and wishes passed");
	await go("settings");
	await ready();
	await off();
	await check(
		admin
			.from("books")
			.update({ title: "Changed elsewhere" })
			.eq("id", item.id),
	);
	await check(
		admin
			.from("series_wishes")
			.update({ title: "Updated series" })
			.eq("title", "Private series")
			.eq("user_id", user.id),
	);
	// Fail the final table after the book pages have succeeded.
	await p.route(
		"**/rest/v1/series_wishes*",
		(route) =>
			route.fulfill({ status: 400, json: { message: "simulated failure" } }),
		{ times: 1 },
	);
	await online(true);
	await p
		.getByText(/Sync failed/)
		.first()
		.waitFor();
	assert.deepEqual(await db(), [[user.id, ["Cached book"]]]);
	assert.ok(await p.locator("input[type=file]").isDisabled());
	await click("Try again");
	await enabled();
	await ready();
	assert.deepEqual(await db(), [[user.id, ["Changed elsewhere"]]]);
	await go("wishlist");
	await seriesToggle.click();
	await p.getByLabel("Priority for Updated series").waitFor();
	await go("library/" + item.id + "/edit");
	await fill("title", "Draft survives");
	await online(false);
	await off();
	assert.ok(await p.locator("#title").isDisabled());
	await online(true);
	await p.waitForFunction(
		() => !document.querySelector("#title").matches(":disabled"),
	);
	assert.equal(await p.locator("#title").inputValue(), "Draft survives");
	await p.locator("button[type=submit]").last().click();
	await wait("Book saved to your account.");
	assert.deepEqual(await db(), [[user.id, ["Draft survives"]]]);
	console.log("Sync, drafts and saved cache passed");
	await go("settings");
	await ready();
	const paths = await p.evaluate(async () => {
		const names = await caches.keys();
		const cache = await caches.open(
			names.find((n) => n.startsWith("folio-shell-")),
		);
		return (await cache.keys()).map((r) => new URL(r.url).pathname);
	});
	assert.ok(
		paths.includes("/index.html") &&
			paths.every(
				(path) => path === "/index.html" || path.startsWith("/assets/"),
			),
	);
	await p.route("**/functions/v1/metadata-lookup", (route) =>
		route.fulfill({
			json: {
				warnings: [],
				results: [
					{
						id: "1",
						source: "Hardcover",
						url: "https://hardcover.app/books/2/editions",
						title: "Project Hail Mary",
						author: "Andy Weir",
						isbn: "9780306406157",
						totalPages: "200",
						genre: "Science",
						series: "",
						publisher: "",
						published: "",
						format: "",
					},
				],
			},
		}),
	);
	await go("discover");
	await p.getByRole("button", { name: "Find editions" }).first().click();
	await click("Add to library");
	await wait("Added Project Hail Mary to your library.");
	await go("settings");
	await ready();
	const otherTab = await context.newPage();
	await otherTab.goto("http://127.0.0.1:4173/library");
	await otherTab.getByText("Draft survives", { exact: true }).first().waitFor();
	await online(false);
	await off();
	await click("Sign out");
	await otherTab.getByText("Sign in again", { exact: true }).waitFor();
	assert.ok(
		!(await otherTab.locator("body").innerText()).includes("Draft survives"),
	);
	await otherTab.close();
	await wait("Sign in to Folio");
	assert.deepEqual(await db(), []);
	await online(true);
	await sign(second);
	await ready();
	assert.deepEqual(await db(), [[b.id, []]]);
	await go("");
	await p.getByRole("button", { name: "Set reading goal" }).waitFor();
	await online(false);
	await go("library");
	await wait("Your library is empty");
	assert.ok(!(await p.locator("body").innerText()).includes("Draft survives"));
	console.log("Offline signout and second account passed");
	await online(true);
	await go("settings");
	await ready();
	await click("Sign out");
	await wait("Sign in to Folio");
	assert.deepEqual(await db(), []);
	// Without IndexedDB, online browsing remains usable and the UI reports the limitation.
	await p.addInitScript(() =>
		Object.defineProperty(window, "indexedDB", {
			get() {
				throw new Error("Storage blocked");
			},
		}),
	);
	await go("settings");
	await sign(second);
	await p.getByText(/Offline copy unavailable/).waitFor();
	await online(false);
	await go("library");
	await p.getByText(/No offline copy/).waitFor();
	await online(true);
	await wait("Your library is empty");
	assert.deepEqual(errors, []);
	console.log("Failed sync, retry and unavailable storage passed");
} finally {
	await browser.close();
	for (const id of ids)
		assert.equal((await admin.auth.admin.deleteUser(id)).error, null);
}
