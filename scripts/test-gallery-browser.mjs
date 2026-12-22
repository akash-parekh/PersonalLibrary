// Run against a local production preview. Auth, storage and catalogue calls are fixtures.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const { chromium } = await import(
	process.env.PLAYWRIGHT_MODULE || "playwright"
);
const site = "http://127.0.0.1:" + (process.env.PREVIEW_PORT || 4173);
const output = process.env.GALLERY_PREVIEWS;
if (output) await mkdir(output, { recursive: true });
const user = { id: crypto.randomUUID(), email: "reader@example.com" };
const titles = [
	"Amber Sky",
	"Blue Hour",
	"Cypress",
	"Driftwood",
	"Evenfall",
	"First Snow",
	"Glass Lake",
	"High Tide",
	"In Transit",
	"Juniper",
	"Kindred",
	"Lost Seas",
];
const authors = [
	"Mina Hart",
	"Leon Yu",
	"Nina Ray",
	"Alex Bell",
	"Mira West",
	"Rowan Vale",
];
const seedBooks = titles.map((title, n) => ({
	id: crypto.randomUUID(),
	title,
	author: authors[n % 6],
	ownership: n < 6 ? "Owned" : "Want to Buy",
	reading: [
		"Reading",
		"Read",
		"Want to Read",
		"Reading",
		"On Hold",
		"Untracked",
	][n % 6],
	priority: n === 7 ? "High" : "Normal",
	created_at: new Date().toISOString(),
	version: 1,
	genre:
		n === 0
			? "Fantasy, Fiction; Fantasy, Art, Design, History, Mystery"
			: n === 1
				? "fantasy; Fiction"
				: "Fiction",
	series: n === 0 ? "The Farseer Trilogy" : "",
	notes: "",
	rating: null,
	total_pages: 200,
	progress: n % 3 === 0 ? 85 : null,
	progress_unit: "pages",
	cover:
		n === 5 ? null : { source: "Upload", path: user.id + "/" + n + ".png" },
}));
const docs = seedBooks.map(({ title, author }, n) => ({
	key: "/works/OL" + (n + 1) + "W",
	title: title + " II",
	author_name: [author],
	cover_i: n === 4 ? -1 : n + 1,
	ratings_average: 4.7 - n / 20,
	ratings_count: 800 - n * 36,
}));
function jacket(n, publicCover) {
	const color = [
		"#b34b2d",
		"#203c64",
		"#174a41",
		"#5f4640",
		"#4e3457",
		"#436473",
	][n % 6];
	return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450"><rect width="300" height="450" fill="${color}"/><circle cx="${80 + (n % 4) * 46}" cy="232" r="71" fill="#f2cd86"/><path fill="#e1eee5" opacity=".6" d="M0 300L90 ${172 + (n % 5) * 25} 240 301 300 257V450H0Z"/><path fill="#0f222b" d="M0 308 Q110 ${365 - (n % 4) * 39} 300 268V450H0Z"/><g text-anchor="middle" x="150" fill="white"><text x="150" y="87" font-size="38" font-family="Georgia">${titles[n]}${publicCover ? " II" : ""}</text><text x="150" y="402" font-size="17" letter-spacing="3">${authors[n % 6].toUpperCase()}</text></g></svg>`;
}
const browser = await chromium.launch({ channel: "chrome" });
try {
	for (const theme of ["light", "dark"]) {
		const wishes = [];
		const books = structuredClone(seedBooks);
		const page = await browser.newPage({
			colorScheme: theme,
			serviceWorkers: "block",
		});
		page.setDefaultTimeout(9000);
		const errors = [];
		page.on("pageerror", (e) => errors.push(e.message));
		await page.route("**/*", async (route) => {
			const req = route.request(),
				u = new URL(req.url()),
				path = u.pathname;
			if (u.origin === site) return route.continue();
			const json = (data) => route.fulfill({ json: data });
			if (u.hostname === "openlibrary.org") {
				assert.ok(u.searchParams.get("fields").split(",").includes("cover_i"));
				return json({ docs });
			}
			if (
				u.hostname === "covers.openlibrary.org" ||
				path.includes("/book-covers/")
			) {
				const n =
					u.hostname === "covers.openlibrary.org"
						? Number(path.match(/(\d+)-M/)[1]) - 1
						: Number(path.match(/(\d+)\.png/)[1]);
				if (n === 1) await new Promise((resolve) => setTimeout(resolve, 150));
				if (n === 2) return route.fulfill({ status: 404, body: "" });
				return route.fulfill({
					contentType: "image/svg+xml",
					body: jacket(n, u.hostname === "covers.openlibrary.org"),
				});
			}
			if (path.endsWith("/token"))
				return json({
					user,
					access_token: "fixture",
					refresh_token: "fixture",
					expires_in: 3600,
					token_type: "bearer",
				});
			if (path.endsWith("/user")) return json(user);
			if (path.endsWith("/metadata-lookup")) {
				const body = req.postDataJSON();
				const page = body?.page ?? 0;
				if (body?.query === "Eli Rose") {
					return json({
						warnings: [],
						hasMore: false,
						results: [
							{
								title: "Rosewater",
								author: "Eli Rose",
								source: "Hardcover",
								id: "9",
								url: "https://hardcover.app/books/9/editions",
								isbn: "9780306406171",
								format: "Hardcover",
								published: "",
								publisher: "",
								genre: "",
								series: "",
								totalPages: "",
							},
						],
					});
				}
				const saltwind = {
					title: "Saltwind",
					author: "Eli Rose",
					source: "Hardcover",
					url: "https://hardcover.app/books/2/editions",
					series: "",
					genre: "",
					totalPages: "",
					published: "",
					publisher: "",
				};
				return json({
					warnings: [],
					hasMore: page === 0,
					results:
						page === 0
							? [
									{
										...saltwind,
										id: "2",
										isbn: "9780306406157",
										format: "",
									},
									{
										...saltwind,
										id: "3",
										isbn: "9780140328721",
										format: "Paperback",
									},
								]
							: [
									{
										...saltwind,
										title: "Silt Tide",
										author: "Eli Rose and Mina Hart",
										id: "4",
										isbn: "9780306406164",
										format: "Hardcover",
									},
								],
				});
			}
			if (path.endsWith("/series_wishes")) {
				const objectResponse = (req.headers().accept ?? "").includes(
					"vnd.pgrst.object",
				);
				const matches = () => {
					const id = (u.searchParams.get("id") ?? "").replace(/^eq\./, "");
					const priority = (u.searchParams.get("priority") ?? "").replace(
						/^eq\./,
						"",
					);
					return wishes.findIndex(
						(wish) =>
							wish.id === id &&
							(!u.searchParams.has("priority") || wish.priority === priority),
					);
				};
				if (req.method() === "POST")
					wishes.push({
						...req.postDataJSON(),
						id: crypto.randomUUID(),
						version: 1,
					});
				if (req.method() === "PATCH") {
					const index = matches();
					if (index >= 0) wishes[index].priority = req.postDataJSON().priority;
					const result = index >= 0 ? wishes[index] : null;
					return json(objectResponse ? result : result ? [result] : []);
				}
				if (req.method() === "DELETE") {
					const index = matches();
					const result = index >= 0 ? wishes.splice(index, 1)[0] : null;
					return json(objectResponse ? result : result ? [result] : []);
				}
				return json(wishes);
			}
			if (path.endsWith("/books")) {
				if (req.method() === "POST") {
					const payload = req.postDataJSON();
					const book = {
						...payload,
						id: crypto.randomUUID(),
						version: 1,
						created_at: new Date().toISOString(),
					};
					books.push(book);
					return json([book]);
				}
				if (req.method() === "PATCH") {
					const book = books.find(
						(b) => "eq." + b.id === u.searchParams.get("id"),
					);
					Object.assign(book, req.postDataJSON(), {
						version: book.version + 1,
					});
					return json([book]);
				}
				if (req.method() === "DELETE") {
					const index = books.findIndex(
						(b) => "eq." + b.id === u.searchParams.get("id"),
					);
					return json(index < 0 ? [] : books.splice(index, 1));
				}
				return json(
					u.searchParams.get("archived_at") === "not.is.null" ? [] : books,
				);
			}
			return json([]);
		});
		const button = (name) =>
			page.getByRole("button", { name, exact: true }).first();
		await page.goto(site + "/library");
		await page.locator("[name=email]").fill(user.email);
		await page.locator("[name=password]").fill("fixture-password");
		await button("Sign in").click();
		await button("Insights").waitFor();
		for (const tab of ["Home", "Library", "Discover", "Wishlist"]) {
			await page.getByRole("link", { name: tab, exact: true }).click();
			await page
				.getByRole("heading", { level: 1, name: tab, exact: true })
				.waitFor();
			await page.locator("article h3").first().waitFor();
			await page.waitForFunction(
				() => document.querySelector("article img")?.naturalWidth > 0,
			);
			for (const width of [320, 412, 1024, 1440]) {
				await page.setViewportSize({
					width,
					height: width === 412 ? 892 : 1024,
				});
				assert.equal(
					await page
						.locator("main header[data-scenic] a[aria-label='Folio home']")
						.isVisible(),
					width < 840,
				);
				for (const scale of [100, 200]) {
					await page.evaluate(
						(s) => (document.documentElement.style.fontSize = s + "%"),
						scale,
					);
					await page.evaluate(() => document.fonts.ready);
					const [overflow, ratio] = await page.evaluate(() => {
						const cover = document
							.querySelector("article img")
							.parentElement.getBoundingClientRect();
						return [
							document.documentElement.scrollWidth - innerWidth,
							cover.width / cover.height,
						];
					});
					assert.ok(
						overflow <= 1 && Math.abs(ratio - 2 / 3) < 0.01,
						JSON.stringify({ theme, tab, width, scale, overflow, ratio }),
					);
					if (output && scale === 100 && [1440, 412].includes(width)) {
						await page.waitForTimeout(200);
						await page.screenshot({
							path: join(output, tab + "-" + theme + "-" + width + ".png"),
						});
					}
				}
			}
			await page.evaluate(
				() => (document.documentElement.style.fontSize = "100%"),
			);
			if (tab === "Library") {
				await page.locator('[data-placeholder="Cypress"]').waitFor();
				await page.locator('[data-placeholder="First Snow"]').waitFor();
				assert.equal(
					await page.locator("article progress").first().getAttribute("value"),
					"43",
				);
				await button("Filters").click();
				await button("Fantasy (2)").click();
				assert.equal(await page.locator("article").count(), 2);
				await page.getByText("All genres (6)").click();
				await page.getByLabel("Find a genre").fill("myst");
				await button("Mystery (1)").click();
				assert.equal(await page.locator("article").count(), 1);
				await button("Mystery (1)").click();
				const ownership = page.locator("#shelf-filters select");
				await ownership.selectOption("Want to Buy");
				assert.equal(await page.locator("article").count(), 6);
				await ownership.selectOption("");
				await button("Read (2)").click();
				assert.equal(await page.locator("article").count(), 2);
				await button("All books (12)").click();
				assert.equal(await page.locator("article").count(), 12);
				await button("Filters").click();
				await button("List view").click();
				await button("Grid view").click();
				await button("Log status for Amber Sky").click();
				await page.getByRole("dialog").waitFor();
				await page.keyboard.press("Escape");
				await button("Read (2)").click();
				await page.waitForFunction(
					() => new URLSearchParams(location.search).get("reading") === "Read",
				);
				assert.equal(await page.locator("article").count(), 2);
				await page.reload();
				await page.getByLabel("Search library").waitFor();
				assert.equal(await page.locator("article").count(), 2);
				await button("All books (12)").click();
				await page.getByLabel("Search library").fill("Amber");
				await page.waitForFunction(
					() => new URLSearchParams(location.search).get("q") === "Amber",
				);
				assert.equal(await page.locator("article").count(), 1);
				await page.reload();
				await page.getByLabel("Search library").waitFor();
				assert.equal(
					await page.getByLabel("Search library").inputValue(),
					"Amber",
				);
				assert.equal(await page.locator("article").count(), 1);
				await button("Clear all").click();
				assert.equal(await page.locator("article").count(), 12);
			}
			if (tab === "Discover") {
				await page.locator('[data-placeholder="Cypress II"]').waitFor();
				await page.locator('[data-placeholder="Evenfall II"]').waitFor();
				await button("Show more").click();
				assert.equal(await page.locator("article").count(), 12);
				await button("Show less").click();
				assert.equal(await page.locator("article").count(), 10);
				assert.equal(
					await page
						.getByRole("region", { name: "Recommendations" })
						.locator("article")
						.count(),
					4,
				);
				await button("Search books ↓").click();
				assert.equal(await page.locator("#catalogue input:focus").count(), 1);
				await page.locator("#catalogue input").fill("Farseer Triology");
				await page.waitForFunction(
					() =>
						new URLSearchParams(location.search).get("q") ===
						"Farseer Triology",
				);
				await button("Search").click();
				await page.getByRole("heading", { name: "Saltwind" }).waitFor();
				await page.reload();
				await page.getByRole("heading", { name: "Saltwind" }).waitFor();
				assert.equal(
					await page
						.locator("#catalogue input[name=catalogue-query]")
						.inputValue(),
					"Farseer Triology",
				);
				assert.equal(
					await page.getByRole("heading", { name: "Top rated" }).count(),
					0,
				);
				assert.equal(
					await page.getByRole("region", { name: "Recommendations" }).count(),
					0,
				);
				assert.equal(
					await page.getByRole("heading", { name: "Top rated" }).count(),
					0,
				);
				await page.getByText("Save a series to Wishlist").click();
				await page.getByLabel("Series name").fill("Farseer Trilogy");
				await button("Save series").click();
				await page.getByText(/Already on your/).waitFor();
				assert.equal(wishes.length, 1);
				assert.equal(
					await page.locator("#catalogue a[href*='view=series']").count(),
					1,
				);
				const selector = page.getByLabel("Choose edition of Saltwind");
				assert.equal(await page.locator("#catalogue article").count(), 1);
				await selector.selectOption("1");
				await page.getByText(/ISBN 9780140328721/).waitFor();
				await page
					.getByRole("button", { name: /Review edition/ })
					.first()
					.click();
				await page
					.getByRole("heading", { name: "Review this edition" })
					.waitFor();
				await button("Back to results").click();
				await button("Add to library").click();
				await page.getByText("Added Saltwind to your library.").waitFor();
				assert.equal(books.at(-1).ownership, "Owned");
				assert.equal(books.at(-1).reading, "Untracked");
				await page.getByText(/In your library · Owned · Untracked/).waitFor();
				await button("Undo").click();
				await page.getByText("Removed Saltwind from your library.").waitFor();
				await button("Add to library").waitFor();
				await button("Save to wishlist").click();
				await page.getByText("Added Saltwind to your wishlist.").waitFor();
				assert.equal(books.at(-1).ownership, "Want to Buy");
				assert.equal(books.at(-1).isbn, "9780140328721");
				await page.getByRole("heading", { name: "Saltwind" }).waitFor();
				await page
					.getByRole("button", { name: "Set status for Saltwind" })
					.waitFor();
				await page.getByText(/On your wishlist/).waitFor();
				await button("Load more results").click();
				await page.getByRole("heading", { name: "Silt Tide" }).waitFor();
				assert.equal(await button("Load more results").count(), 0);
				await button("Add with status").click();
				await page.getByRole("heading", { name: "Add with status" }).waitFor();
				await page.getByRole("radio", { name: /^Reading/ }).check();
				await button("Add book").click();
				await page.getByText("Added Silt Tide to your library.").waitFor();
				assert.equal(books.at(-1).title, "Silt Tide");
				assert.equal(books.at(-1).ownership, "Owned");
				assert.equal(books.at(-1).reading, "Reading");
				await page.getByText(/In your library · Owned · Reading/).waitFor();
				await button("Back to recommendations").click();
				await page.getByRole("heading", { name: "Top rated" }).waitFor();
				await button("Find editions").click();
				await page.getByRole("heading", { name: "Saltwind" }).waitFor();
				await page.getByLabel("Choose edition of Saltwind").selectOption("1");
				await page
					.getByRole("button", { name: "Set status for Saltwind" })
					.waitFor();
				await page
					.getByRole("button", { name: "More by author: Eli Rose" })
					.first()
					.click();
				await page.getByRole("heading", { name: "Rosewater" }).waitFor();
				assert.equal(
					await page
						.locator("#catalogue input[name=catalogue-query]")
						.inputValue(),
					"Eli Rose",
				);
				assert.equal(new URL(page.url()).searchParams.get("q"), "Eli Rose");
			}
			if (tab === "Wishlist") {
				await page.getByRole("heading", { name: "Saltwind" }).waitFor();
				await button("Series (1)").click();
				await page.getByLabel("Priority for Farseer Trilogy").waitFor();
				await page.locator("article img").first().waitFor();
				await page.getByText("0 of 1 book read").waitFor();
				await page.getByText("1 owned · 1 reading").waitFor();
				assert.equal(await page.getByLabel("Series title").count(), 0);
				await page
					.getByRole("link", { name: "View series Farseer Trilogy" })
					.click();
				await page
					.getByRole("heading", { level: 1, name: "Farseer Trilogy" })
					.waitFor();
				await page
					.getByRole("heading", { name: "Books in this series" })
					.waitFor();
				await page
					.getByRole("link", { name: /Amber Sky/ })
					.first()
					.waitFor();
				assert.match(
					await page
						.getByRole("link", { name: "Add a book", exact: true })
						.first()
						.getAttribute("href"),
					/series=Farseer%20Trilogy/,
				);
				await button("Log status for Amber Sky").click();
				await page.getByRole("dialog").waitFor();
				await page.getByRole("radio", { name: /^Read / }).check();
				await button("Save status").click();
				await page.getByText("All books read").waitFor();
				assert.equal(
					await page
						.getByLabel("Books read in Farseer Trilogy")
						.getAttribute("value"),
					"1",
				);
				await page
					.getByLabel("Priority for Farseer Trilogy")
					.selectOption("High");
				await page.getByText("Priority updated.").waitFor();
				for (const width of [1440, 412, 320]) {
					await page.setViewportSize({ width, height: 920 });
					for (const scale of [100, 200]) {
						await page.evaluate(
							(s) => (document.documentElement.style.fontSize = s + "%"),
							scale,
						);
						await page.evaluate(() => document.fonts.ready);
						assert.ok(
							await page.evaluate(
								() => document.documentElement.scrollWidth <= innerWidth + 1,
							),
							JSON.stringify({
								theme,
								page: "series",
								width,
								scale,
							}),
						);
					}
				}
				await page.evaluate(
					() => (document.documentElement.style.fontSize = "100%"),
				);
				await page
					.getByRole("link", { name: "Add a book", exact: true })
					.first()
					.click();
				assert.equal(
					await page.getByLabel("Series").inputValue(),
					"Farseer Trilogy",
				);
				await page.getByLabel("Title (required)").fill("Fool's Errand");
				await button("Add to library").click();
				await page
					.getByRole("heading", { level: 1, name: "Fool's Errand" })
					.waitFor();
				await page.getByRole("link", { name: "Wishlist", exact: true }).click();
				await page
					.getByRole("heading", { level: 1, name: "Wishlist" })
					.waitFor();
				await button("Series (1)").click();
				await page.getByText("1 of 2 books read").waitFor();
				assert.equal(await page.getByText("All books read").count(), 0);
				await page
					.getByRole("link", { name: "View series Farseer Trilogy" })
					.click();
				await page
					.getByRole("heading", { level: 1, name: "Farseer Trilogy" })
					.waitFor();
				await button("Log status for Fool's Errand").click();
				await page.getByRole("dialog").waitFor();
				await page.getByRole("radio", { name: /^Read / }).check();
				await button("Save status").click();
				await page.getByText("All books read").waitFor();
				assert.equal(
					await page
						.getByLabel("Books read in Farseer Trilogy")
						.getAttribute("value"),
					"2",
				);
				await page.getByRole("link", { name: /Back to series wishes/ }).click();
				await page.getByText("All books read").waitFor();
				await button("Add series").click();
				await page
					.getByLabel("Series title")
					.fill("Percy Jackson and The Olympians");
				await button("Save series").click();
				await page
					.locator('[data-placeholder="Percy Jackson and The Olympians"]')
					.waitFor();
				assert.equal(await page.locator("article").count(), 2);
				assert.equal(
					await page.getByLabel("Priority for Farseer Trilogy").inputValue(),
					"High",
				);
				for (const width of [1440, 412, 320]) {
					await page.setViewportSize({ width, height: 920 });
					for (const scale of [100, 200]) {
						await page.evaluate(
							(s) => (document.documentElement.style.fontSize = s + "%"),
							scale,
						);
						await page.evaluate(() => document.fonts.ready);
						assert.ok(
							await page.evaluate(
								() => document.documentElement.scrollWidth <= innerWidth + 1,
							),
							JSON.stringify({
								theme,
								page: "wishlist-series",
								width,
								scale,
							}),
						);
					}
					await page.evaluate(
						() => (document.documentElement.style.fontSize = "100%"),
					);
					assert.equal(
						await page
							.getByRole("heading", { level: 1, name: "Wishlist" })
							.count(),
						1,
					);
					await page.waitForTimeout(200);
					if (output && width !== 320)
						await page.screenshot({
							path: join(output, "Series-" + theme + "-" + width + ".png"),
						});
				}
				await button("Remove Farseer Trilogy").click();
				await page.getByRole("dialog").waitFor();
				await page.keyboard.press("Escape");
				await button("Books (7)").click();
				await page.getByLabel("Purchase priority").selectOption("High");
				assert.equal(await page.locator("article").count(), 1);
				await button("Mark as owned").click();
				await page.getByText(/Marked as owned/).waitFor();
				await page
					.getByRole("status")
					.filter({ hasText: "Marked as owned" })
					.getByRole("button", { name: "Undo", exact: true })
					.click();
				await page.getByRole("heading", { name: "High Tide" }).waitFor();
			}
			console.log(theme, tab, "passed");
		}
		assert.deepEqual(errors, []);
		await page.close();
	}
} finally {
	await browser.close();
}
