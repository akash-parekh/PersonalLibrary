import assert from "node:assert/strict";
import { test } from "node:test";
import {
	googleCandidates,
	hardcoverCandidates,
	isbn,
	languageName,
	lookup,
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
test("Hardcover match avoids Google and uses variables for user input", async () => {
	const calls = [];
	const result = await lookup(
		'title "query"',
		{ hardcover: "secret", google: "key" },
		async (url, init) => {
			calls.push(JSON.parse(init.body));
			return response(
				calls.length === 1 ? { data: { search: { ids: ["2"] } } } : hard,
			);
		},
	);
	assert.equal(result.results[0].source, "Hardcover");
	assert.equal(calls.length, 2);
	assert.equal(calls[0].variables.q, 'title "query"');
	assert.ok(!calls[0].query.includes('title "query"'));
});
test("ISBN search queries exact edition rather than work default", async () => {
	let body;
	await lookup("9780306406157", { hardcover: "secret" }, async (_url, init) => {
		body = JSON.parse(init.body);
		return response(hard);
	});
	assert.deepEqual(body.variables.where, { isbn_13: { _eq: "9780306406157" } });
});
test("Hardcover failure falls back without exposing provider errors or secrets", async () => {
	let n = 0;
	const r = await lookup(
		"Fixture",
		{ hardcover: "secret", google: "key" },
		async () => {
			if (++n === 1) throw Error("secret");
			return response(google);
		},
	);
	assert.equal(r.results[0].source, "Google Books");
	assert.ok(!JSON.stringify(r).includes("secret"));
	assert.equal(n, 2);
});
test("empty Hardcover falls back to Google", async () => {
	let n = 0;
	const r = await lookup(
		"Fixture",
		{ hardcover: "secret", google: "key" },
		async () =>
			response(
				++n === 1
					? { data: { search: { ids: [] } } }
					: n === 2
						? { data: { editions: [] } }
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
	assert.ok(r.warnings.join(" ").includes("manually"));
});
test("no credentials makes no network requests", async () => {
	const r = await lookup("Fixture", {}, async () => {
		throw Error("must not call");
	});
	assert.equal(r.results.length, 0);
	assert.equal(r.warnings.length, 2);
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
