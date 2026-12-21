import assert from "node:assert/strict";
import { test } from "node:test";
import {
	diversifyCandidates,
	googleCandidates,
	hardcoverCandidates,
	isbn,
	languageName,
	lookup,
	MAX_SEARCH_PAGE,
	mergeCandidates,
	SEARCH_PAGE_SIZE,
} from "../supabase/functions/metadata-lookup/providers.ts";

const edition = {
	id: 1,
	book_id: 2,
	title: "Fixture",
	isbn_13: "9780306406157",
	pages: 200,
	physical_format: "Hardcover",
	release_date: "2024-03-01",
	publisher: { name: "Fixture Press" },
	language: { language: "English" },
	book: { contributions: [{ author: { name: "Writer" } }] },
};
const hard = { data: { editions: [edition] } };
const google = {
	items: [
		{
			id: "a",
			volumeInfo: {
				title: "Fallback",
				authors: ["Writer"],
				industryIdentifiers: [{ identifier: "9780306406157" }],
				pageCount: 100,
			},
		},
	],
};
const response = (data) => new Response(JSON.stringify(data));
test("ISBN checksums and normalization", () => {
	assert.equal(isbn("978-0-306-40615-7"), "9780306406157");
	assert.equal(isbn("9780306406158"), "");
});
test("edition mapping retains unknown fields without inventing defaults", () => {
	const [r] = hardcoverCandidates(hard);
	assert.equal(r.author, "Writer");
	assert.equal(r.publisher, "Fixture Press");
	assert.equal(r.totalPages, "200");
	assert.equal(r.isbn, "9780306406157");
	assert.equal(r.format, "Hardcover");
	assert.equal(r.language, "English");
	assert.equal(r.published, "2024-03-01");
	const [missing] = hardcoverCandidates({
		data: { editions: [{ id: 3, title: "Bare" }] },
	});
	assert.equal(missing.publisher, "");
	assert.equal(missing.format, "");
	assert.equal(missing.language, "");
});
test("edition language accepts provider codes and human names", () => {
	assert.equal(languageName("en"), "English");
	assert.equal(languageName("fr"), "French");
	assert.equal(languageName("English"), "English");
	assert.equal(languageName(""), "");
	const [g] = googleCandidates({
		items: [
			{
				id: "a",
				volumeInfo: {
					title: "Book",
					language: "en",
					publisher: "Example Press",
					publishedDate: "2020-05-01",
				},
			},
		],
	});
	assert.equal(g.language, "English");
	assert.equal(g.publisher, "Example Press");
	assert.equal(g.published, "2020-05-01");
});
test("Google mapping discards invalid identifiers and nonpositive pages", () => {
	const [r] = googleCandidates({
		items: [
			{
				id: "a",
				volumeInfo: {
					title: "Book",
					pageCount: 0,
					industryIdentifiers: [{ identifier: "bad" }],
				},
			},
		],
	});
	assert.equal(r.isbn, "");
	assert.equal(r.totalPages, "");
});
test("lookup combines Hardcover and Google results and uses variables for user input", async () => {
	const hardcoverCalls = [];
	const googleUrls = [];
	const result = await lookup(
		'title "query"',
		{ hardcover: "secret", google: "key" },
		async (url, init) => {
			if (String(url).includes("api.hardcover.app")) {
				hardcoverCalls.push(JSON.parse(init.body));
				return response(
					hardcoverCalls.length === 1
						? { data: { search: { ids: ["2"] } } }
						: hard,
				);
			}
			googleUrls.push(String(url));
			return response({
				items: [
					{
						id: "a",
						volumeInfo: {
							title: "Fallback",
							authors: ["Other Writer"],
							industryIdentifiers: [{ identifier: "9780306406157" }],
						},
					},
					{
						id: "b",
						volumeInfo: {
							title: "Google Extra",
							authors: ["Another Writer"],
						},
					},
				],
			});
		},
	);
	assert.equal(hardcoverCalls.length, 2);
	assert.equal(hardcoverCalls[0].variables.q, 'title "query"');
	assert.ok(!hardcoverCalls[0].query.includes('title "query"'));
	assert.equal(googleUrls.length, 1);
	assert.equal(new URL(googleUrls[0]).searchParams.get("q"), 'title "query"');
	assert.deepEqual(
		result.results.map((item) => [item.source, item.title]),
		[
			["Hardcover", "Fixture"],
			["Google Books", "Google Extra"],
		],
	);
});
test("ISBN search queries exact edition rather than work default", async () => {
	let body;
	await lookup("9780306406157", { hardcover: "secret" }, async (_url, init) => {
		body = JSON.parse(init.body);
		return response(hard);
	});
	assert.deepEqual(body.variables.where, { isbn_13: { _eq: "9780306406157" } });
});
test("Hardcover failure still returns Google results without exposing secrets", async () => {
	let n = 0;
	const r = await lookup(
		"Fixture",
		{ hardcover: "secret", google: "key" },
		async (url) => {
			n++;
			if (String(url).includes("api.hardcover.app")) throw Error("secret");
			return response(google);
		},
	);
	assert.equal(r.results[0].source, "Google Books");
	assert.ok(!JSON.stringify(r).includes("secret"));
	assert.equal(n, 2);
	assert.ok(r.warnings.join(" ").includes("Showing Google Books results."));
});
test("empty Hardcover still returns Google results", async () => {
	const r = await lookup(
		"Fixture",
		{ hardcover: "secret", google: "key" },
		async (url) =>
			response(
				String(url).includes("api.hardcover.app")
					? { data: { search: { ids: [] } } }
					: google,
			),
	);
	assert.equal(r.results[0].source, "Google Books");
});
test("both unavailable preserves manual fallback", async () => {
	const r = await lookup(
		"Fixture",
		{ hardcover: "secret", google: "key" },
		async () => new Response("", { status: 429 }),
	);
	assert.equal(r.results.length, 0);
	const warnings = r.warnings.join(" ");
	assert.ok(warnings.includes("Hardcover is unavailable."));
	assert.ok(warnings.includes("Google Books is unavailable."));
	assert.ok(warnings.includes("manually"));
});
test("no credentials makes no network requests", async () => {
	const r = await lookup("Fixture", {}, async () => {
		throw Error("must not call");
	});
	assert.equal(r.results.length, 0);
	const warnings = r.warnings.join(" ");
	assert.ok(warnings.includes("Hardcover is not configured."));
	assert.ok(warnings.includes("Google Books is not configured."));
	assert.ok(warnings.includes("manually"));
});

test("global quota denial prevents outbound requests and permits fallback", async () => {
	const providers = [];
	let calls = 0;
	const result = await lookup(
		"Fixture",
		{ hardcover: "secret", google: "key" },
		async () => {
			calls++;
			return response(google);
		},
		async (provider) => {
			providers.push(provider);
			return provider === "google";
		},
	);
	assert.deepEqual(providers, ["hardcover", "google"]);
	assert.equal(calls, 1);
	assert.equal(result.results[0].source, "Google Books");
});
test("each Hardcover request reserves a quota slot", async () => {
	let calls = 0;
	let reservations = 0;
	const result = await lookup(
		"Fixture",
		{ hardcover: "secret" },
		async () => {
			calls++;
			return response({ data: { search: { ids: [2] } } });
		},
		async () => ++reservations === 1,
	);
	assert.equal(calls, 1);
	assert.equal(reservations, 2);
	assert.equal(result.results.length, 0);
});
test("provider-wide budget failure fails closed", async () => {
	let calls = 0;
	const result = await lookup(
		"Fixture",
		{ hardcover: "secret", google: "key" },
		async () => {
			calls++;
			return response(google);
		},
		async () => {
			throw Error("budget unavailable");
		},
	);
	assert.equal(calls, 0);
	assert.deepEqual(result.results, []);
});
test("genre/series mapping uses explicit public provider fields", () => {
	const [h] = hardcoverCandidates({
		data: {
			editions: [
				{
					...edition,
					book: {
						...edition.book,
						cached_tags: { Genre: [{ tag: "Fantasy" }] },
						cached_featured_series: { series: { name: "A series" } },
					},
				},
			],
		},
	});
	assert.equal(h.genre, "Fantasy");
	assert.equal(h.series, "A series");
	const [g] = googleCandidates({
		items: [
			{ id: "a", volumeInfo: { title: "Book", categories: ["Fiction"] } },
		],
	});
	assert.equal(g.genre, "Fiction");
	assert.equal(g.series, "");
});
test("catalogue results lead with works before alternate editions and cap editions", () => {
	const base = hardcoverCandidates(hard)[0];
	const book = (id, title) => ({
		...base,
		id,
		title,
		author: "Writer",
		isbn: "",
	});
	const ordered = diversifyCandidates(
		[
			book("1", "A"),
			book("2", "A"),
			book("3", "B"),
			book("4", "A"),
			book("5", "A"),
			book("6", "A"),
			book("7", "B"),
			book("8", "C"),
		],
		10,
	);
	assert.deepEqual(
		ordered.map((item) => item.id),
		["1", "3", "8", "2", "4", "5", "7"],
	);
});
test("combined providers interleave ranked works and drop duplicate ISBNs", () => {
	const base = hardcoverCandidates(hard)[0];
	const candidate = (source, id, title, code = "") => ({
		...base,
		source,
		id,
		title,
		isbn: code,
	});
	const merged = mergeCandidates(
		[
			candidate("Hardcover", "1", "A", "9780306406164"),
			candidate("Hardcover", "2", "B", "9780306406157"),
		],
		[
			candidate("Google Books", "g1", "A", "9780306406164"),
			candidate("Google Books", "g2", "C", "9780306406157"),
			candidate("Google Books", "g3", "D"),
			candidate("Google Books", "g4", "E"),
		],
	);
	assert.deepEqual(
		merged.map((item) => item.source + ":" + item.id),
		["Hardcover:1", "Hardcover:2", "Google Books:g3", "Google Books:g4"],
	);
});
test("Hardcover search pagination requests a bounded work page and reports more", async () => {
	const calls = [];
	const ids = Array.from({ length: SEARCH_PAGE_SIZE }, (_, n) => n + 2);
	const editions = ids.map((id, n) => ({
		...edition,
		id,
		book_id: id,
		title: "Work " + n,
		isbn_13: "",
		book: { contributions: [{ author: { name: "Writer" } }] },
	}));
	const result = await lookup(
		"Writer",
		{ hardcover: "secret" },
		async (_url, init) => {
			calls.push(JSON.parse(init.body));
			return response(
				calls.length === 1
					? { data: { search: { ids } } }
					: { data: { editions } },
			);
		},
		undefined,
		{ page: 2 },
	);
	assert.equal(calls.length, 2);
	assert.equal(calls[0].variables.page, 3);
	assert.equal(calls[0].variables.perPage, SEARCH_PAGE_SIZE);
	assert.equal(result.results.length, SEARCH_PAGE_SIZE);
	assert.equal(result.hasMore, true);
});
test("Google Books search pagination requests the next start index", async () => {
	const urls = [];
	const items = Array.from({ length: 20 }, (_, n) => ({
		id: "google-" + n,
		volumeInfo: { title: "Result " + n },
	}));
	const result = await lookup(
		"Writer",
		{ google: "key" },
		async (url) => {
			urls.push(new URL(String(url)));
			return response({ items });
		},
		undefined,
		{ page: 1 },
	);
	assert.equal(urls[0].searchParams.get("maxResults"), "20");
	assert.equal(urls[0].searchParams.get("startIndex"), "20");
	assert.equal(result.results.length, 20);
	assert.equal(result.hasMore, true);
});
test("later empty Hardcover pages still combine Google results", async () => {
	const hosts = [];
	const result = await lookup(
		"Writer",
		{ hardcover: "secret", google: "key" },
		async (url, init) => {
			hosts.push(new URL(String(url)).hostname);
			if (String(url).includes("api.hardcover.app")) {
				assert.equal(JSON.parse(init.body).variables.page, 2);
				return response({ data: { search: { ids: [] } } });
			}
			return response(google);
		},
		undefined,
		{ page: 1 },
	);
	assert.deepEqual(hosts, ["api.hardcover.app", "www.googleapis.com"]);
	assert.equal(result.results.length, 1);
	assert.equal(result.results[0].source, "Google Books");
	assert.equal(result.hasMore, false);
});
test("later empty pages on both providers end pagination", async () => {
	const result = await lookup(
		"Writer",
		{ hardcover: "secret", google: "key" },
		async (url) =>
			response(
				String(url).includes("api.hardcover.app")
					? { data: { search: { ids: [] } } }
					: { items: [] },
			),
		undefined,
		{ page: 1 },
	);
	assert.equal(result.results.length, 0);
	assert.equal(result.hasMore, false);
});
test("cover mapping upgrades Google links and rejects unexpected hosts, keys and mismatched IDs", () => {
	const image = (thumbnail) =>
		googleCandidates({
			items: [
				{ id: "a", volumeInfo: { title: "Book", imageLinks: { thumbnail } } },
			],
		})[0].image;
	const link = "http://books.google.com/books/content?id=a&zoom=1";
	assert.equal(image(link), link.replace("http:", "https:"));
	assert.equal(image(link + "&key=private"), undefined);
	assert.equal(image(link.replace("id=a", "id=b")), undefined);
	assert.equal(image(link.replace(".com", ".com.invalid")), undefined);
	assert.equal(
		hardcoverCandidates({
			data: {
				editions: [
					{
						...edition,
						image: { url: "https://assets.hardcover.app.invalid/b.png" },
					},
				],
			},
		})[0].image,
		undefined,
	);
});

test("a full final page never advertises an invalid next page", async () => {
	const items = Array.from({ length: 20 }, (_, id) => ({
		id: String(id),
		volumeInfo: { title: "Book " + id },
	}));
	const result = await lookup(
		"books",
		{ google: "fixture" },
		async () => Response.json({ items }),
		undefined,
		{ page: MAX_SEARCH_PAGE },
	);
	assert.equal(result.results.length, items.length);
	assert.equal(result.hasMore, false);
});
