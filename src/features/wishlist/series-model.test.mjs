import assert from "node:assert/strict";
import test from "node:test";
import { cleanBook, emptyBook } from "../library/book-model.ts";
import { reviewedMetadata } from "../metadata/metadata-review.ts";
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

const candidate = { title: "Two", series: "Farseer Trilogy" };

test("declining the catalogue series keeps a read book out of progress", () => {
	const saved = cleanBook(
		reviewedMetadata(
			book("two", { reading: "Read" }),
			candidate,
			["title"],
			"",
		),
	);
	assert.equal(saved.metadata.series, candidate.series);
	assert.equal(bookSeriesKey(saved), "");
	assert.equal(seriesProgress([saved], candidate.series).status, "empty");
});

test("clearing an accepted series removes the book even with metadata retained", () => {
	const saved = reviewedMetadata(book("two"), candidate, ["series"], "");
	const first = book("one", { series: "The Farseer Trilogy", reading: "Read" });
	assert.equal(seriesProgress([first, saved], candidate.series).total, 2);
	const cleared = cleanBook({ ...saved, series: " " });
	assert.equal(cleared.metadata.series, candidate.series);
	const books = [first, cleared, book("three", { series: "Another Series" })];
	assert.deepEqual(booksInSeries(books, candidate.series), [first]);
	assert.equal(seriesProgress(books, candidate.series).status, "complete");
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
