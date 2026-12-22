import assert from "node:assert/strict";
import test from "node:test";
import { emptyBook } from "../library/book-model.ts";
import {
	bookSeriesKey,
	booksInSeries,
	seriesKey,
	seriesProgress,
	seriesStatusDetail,
	seriesStatusLabel,
} from "./series-model.ts";

const book = (id, patch = {}) => ({
	...emptyBook,
	id,
	title: id,
	createdAt: "",
	ownership: "Owned",
	reading: "Untracked",
	...patch,
});

test("series keys match case, leading articles, ampersands and whitespace", () => {
	assert.equal(seriesKey("  The Farseer   Trilogy "), "farseer trilogy");
	assert.equal(seriesKey("Farseer Trilogy"), "farseer trilogy");
	assert.equal(seriesKey("Smith & Sons"), seriesKey("Smith and Sons"));
	assert.equal(seriesKey("  "), "");
});

test("series matching uses the book series field then metadata fallback", () => {
	const books = [
		book("one", { series: "The Farseer Trilogy" }),
		book("two", {
			series: "",
			metadata: {
				series: "Farseer Trilogy",
				source: "Hardcover",
				id: "2",
				url: "",
				retrievedAt: "",
				title: "Two",
				author: "",
				isbn: "",
				totalPages: "",
				genre: "",
			},
		}),
		book("three", { series: "Another Series" }),
		book("four", { series: "" }),
	];
	assert.equal(bookSeriesKey(books[1]), "farseer trilogy");
	assert.deepEqual(
		booksInSeries(books, "Farseer Trilogy").map((item) => item.id),
		["one", "two"],
	);
	assert.deepEqual(booksInSeries(books, ""), []);
});

test("series progress distinguishes empty, partial and complete runs", () => {
	const empty = seriesProgress([], "Farseer Trilogy");
	assert.equal(empty.status, "empty");
	assert.equal(empty.total, 0);
	assert.equal(seriesStatusLabel(empty), "No books added yet");
	assert.match(seriesStatusDetail(empty), /Add a book/);

	const partial = seriesProgress(
		[
			book("read", {
				series: "Farseer Trilogy",
				reading: "Read",
				ownership: "Owned",
			}),
			book("reading", {
				series: "The Farseer Trilogy",
				reading: "Reading",
				ownership: "Want to Buy",
			}),
		],
		"Farseer Trilogy",
	);
	assert.equal(partial.status, "in-progress");
	assert.equal(partial.total, 2);
	assert.equal(partial.read, 1);
	assert.equal(partial.reading, 1);
	assert.equal(partial.owned, 1);
	assert.equal(partial.wishlist, 1);
	assert.equal(seriesStatusLabel(partial), "1 of 2 books read");
	assert.equal(
		seriesStatusDetail(partial),
		"1 owned · 1 on wishlist · 1 reading",
	);

	const complete = seriesProgress(
		[
			book("one", { series: "Farseer Trilogy", reading: "Read" }),
			book("two", { series: "farseer trilogy", reading: "Read" }),
		],
		"Farseer Trilogy",
	);
	assert.equal(complete.status, "complete");
	assert.equal(seriesStatusLabel(complete), "All books read");
	assert.equal(seriesStatusDetail(complete), "2 owned");
});
