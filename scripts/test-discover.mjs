import assert from "node:assert/strict";
import test from "node:test";
import { recommendations } from "../src/features/discover/recommendations.ts";
import { goalProgress, localDay } from "../src/features/goals/goal-model.ts";
import { emptyBook } from "../src/features/library/book-model.ts";
import { reviewedMetadata } from "../src/features/metadata/metadata-review.ts";
import {
	googleCandidates,
	hardcoverCandidates,
} from "../supabase/functions/metadata-lookup/providers.ts";

const book = (title, fields = {}) => ({
	...emptyBook,
	id: title,
	title,
	...fields,
});
const history = book("First", {
	reading: "Read",
	genre: "Classics, Fantasy",
	author: "Author",
	series: "Trilogy",
	rating: "5",
});
const wanted = book("Z", { reading: "Want to Read" });
const metadata = {
	source: "Hardcover",
	ratingsCount: 100000,
	communityRating: 5,
	published: "2026-01-02",
};
test("cold start prioritizes Want to Read and never invents books", () => {
	assert.deepEqual(recommendations([], 2026).picks, []);
	const result = recommendations(
		[
			book("A", { metadata }),
			wanted,
			{ ...history, rating: "2" },
			...["Reading", "On Hold", "Did Not Finish"].map((reading) =>
				book(reading, { reading }),
			),
		],
		2026,
	);
	assert.equal(result.personalized, false);
	assert.deepEqual(
		result.picks.map((p) => p.book.title),
		["Z", "A"],
	);
});
test("all six signals contribute their specified weights with explanations", () => {
	const result = recommendations(
		[
			history,
			wanted,
			book("Next", {
				genre: "fantasy",
				author: "Coauthor, Author",
				series: "trilogy",
				metadata,
			}),
			book("Author", { author: "Author" }),
			book("Genre", { genre: "Classics" }),
			book("Series", { series: "Trilogy" }),
		],
		2026,
	);
	assert.deepEqual(
		result.picks.map((p) => p.score),
		[100, 30, 25, 20, 0],
	);
	assert.equal(result.picks[0].reasons.length, 6);
	assert.ok(result.picks.every((p) => p.reasons.length));
});
test("missing or invalid provider data earns no points and personal ratings never substitute", () => {
	const [pick] = recommendations(
		[
			history,
			book("X", {
				rating: "5",
				metadata: {
					...metadata,
					communityRating: 8,
					ratingsCount: -1,
					published: "2031",
				},
			}),
		],
		2026,
	).picks;
	assert.equal(pick.score, 0);
});
test("both catalogues retain community data separately from private ratings", () => {
	const [google] = googleCandidates({
		items: [
			{
				id: "a",
				volumeInfo: {
					title: "A",
					averageRating: 4,
					ratingsCount: 10,
					publishedDate: "2025",
				},
			},
		],
	});
	const [hard] = hardcoverCandidates({
		data: {
			editions: [
				{
					id: 1,
					book_id: 2,
					title: "B",
					release_date: "2025",
					book: { rating: 4, ratings_count: 10 },
				},
			],
		},
	});
	for (const candidate of [google, hard]) {
		const result = reviewedMetadata(history, candidate, [], "now");
		assert.equal(result.metadata.communityRating, 4);
		assert.equal(result.metadata.ratingsCount, 10);
		assert.equal(result.metadata.published, "2025");
		assert.equal(result.rating, "5");
	}
});
test("goals use local calendar boundaries, valid dates and active Read records only", () => {
	const today = localDay(new Date(2026, 0, 2, 0, 1));
	assert.equal(today, "2026-01-02");
	const books = [
		"2026-01-01",
		"2026-01-02",
		"2025-12-31",
		"2026-01-03",
		"2026-02-30",
		"",
	].map((finished) => book(finished, { reading: "Read", finished }));
	books.push(book("Other", { reading: "Reading", finished: today }));
	const { completed, undated } = goalProgress(books, today);
	assert.deepEqual(
		completed.map((b) => b.title),
		["2026-01-01", "2026-01-02"],
	);
	assert.equal(undated.length, 1);
	assert.equal(goalProgress(books, "2026-12-31").completed.length, 3);
	assert.equal(goalProgress(books, "2027-01-01").completed.length, 0);
});

import { discoveryShelves } from "../src/features/discover/shelves.ts";
import { genreOptions } from "../src/features/library/genres.ts";

test("genre counts are per book, ignoring aliases and case", () => {
	assert.deepEqual(
		genreOptions([
			{ genre: "Fantasy, Self help; Self-Help | Art" },
			{ genre: " fantasy ; " },
		]),
		[
			{ label: "Fantasy", count: 2 },
			{ label: "Art", count: 1 },
			{ label: "Self-Help", count: 1 },
		],
	);
});
test("Discover reserves six ratings, removes duplicates and explains matches", () => {
	const works = Array.from({ length: 9 }, (_, i) => ({
		key: String(i),
		title: String(i),
		author_name: [i === 2 ? "Author" : "Other"],
		subject: i === 1 ? ["fantasy"] : [],
	}));
	const { matches, picks } = discoveryShelves(
		[history, book("0")],
		[...works, works[1]],
	);
	assert.deepEqual(
		matches.map((m) => m.item.title),
		["2", "1"],
	);
	assert.equal(picks.length, 6);
	assert.equal(discoveryShelves([], works).matches.length, 0);
	assert.equal(
		discoveryShelves([{ ...history, rating: "1" }], works).matches.length,
		0,
	);
});

test("Discover favors highly rated reading history and rotates authors", () => {
	const works = Array.from({ length: 10 }, (_, i) => ({
		key: String(i),
		title: String(i),
		author_name: [i === 0 ? "Other" : i < 4 ? "Author" : "Unknown"],
		ratings_average: 4.5,
	}));
	const { matches } = discoveryShelves(
		[
			history,
			book("0", { author: "Author" }),
			book("Second", { author: "Other" }),
		],
		works,
	);
	assert.deepEqual(
		matches.map((m) => m.item.title),
		["1", "0", "2", "3"],
	);
});
