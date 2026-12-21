import assert from "node:assert/strict";
import { test } from "node:test";
import {
	emptyBook,
	isbnIdentity,
	validateBook,
} from "../src/features/library/book-model.ts";
import { reviewedMetadata } from "../src/features/metadata/metadata-review.ts";

const candidate = {
	id: "1",
	source: "Hardcover",
	url: "https://hardcover.app/books/2/editions",
	title: "New",
	author: "Writer",
	isbn: "9780306406157",
	totalPages: "200",
	genre: "Science",
	series: "",
	publisher: "Fixture Press",
	published: "2024-03-01",
	format: "Hardcover",
	language: "English",
};
test("review applies only selected fields and preserves personal/private fields", () => {
	const original = {
		...emptyBook,
		title: "Old",
		genre: "Keep genre",
		series: "Keep series",
		notes: "Private",
		ownership: "Owned",
		reading: "Reading",
		progress: "20",
		rating: "4",
		started: "2026-01-01",
	};
	const applied = reviewedMetadata(
		original,
		candidate,
		["title", "isbn", "totalPages"],
		"2026-12-17T00:00:00.000Z",
	);
	assert.equal(applied.title, "New");
	assert.equal(applied.author, "");
	assert.equal(applied.genre, "Keep genre");
	assert.equal(applied.series, "Keep series");
	for (const field of [
		"notes",
		"ownership",
		"reading",
		"progress",
		"rating",
		"started",
	])
		assert.equal(applied[field], original[field]);
	assert.equal(applied.metadata.id, "1");
	assert.equal(applied.metadata.genre, "Science");
	assert.equal(applied.metadata.language, "English");
	assert.equal(applied.metadata.format, "Hardcover");
	assert.equal(applied.metadata.publisher, "Fixture Press");
	assert.equal(applied.metadata.published, "2024-03-01");
	assert.equal(original.metadata, undefined);
});
test("unknown values clear only when explicitly selected", () => {
	const original = { ...emptyBook, series: "Existing" };
	assert.equal(
		reviewedMetadata(original, candidate, [], "now").series,
		"Existing",
	);
	assert.equal(
		reviewedMetadata(original, candidate, ["series"], "now").series,
		"",
	);
});
test("equivalent ISBNs block duplicates but allow same-record edits", () => {
	assert.equal(isbnIdentity("0-306-40615-2"), "9780306406157");
	const books = [
		{
			...emptyBook,
			id: "one",
			createdAt: "now",
			title: "Old",
			isbn: "0306406152",
		},
	];
	assert.ok(
		validateBook({ ...emptyBook, title: "New", isbn: "9780306406157" }, books)
			.isbn,
	);
	assert.equal(
		validateBook(
			{ ...emptyBook, title: "New", isbn: "9780306406157" },
			books,
			"one",
		).isbn,
		undefined,
	);
});
test("refresh cannot bypass progress validation", () => {
	const current = {
		...emptyBook,
		title: "Old",
		progress: "300",
		totalPages: "400",
	};
	const next = reviewedMetadata(current, candidate, ["totalPages"], "now");
	assert.ok(validateBook(next, []).progress);
});
test("cover replacement is explicit and keeps its own source on later refresh", () => {
	const current = {
		...emptyBook,
		cover: { source: "Upload", path: "private" },
	};
	const edition = {
		...candidate,
		image: "https://assets.hardcover.app/edition/1/book.jpeg",
	};
	const now = new Date().toISOString();
	assert.deepEqual(
		reviewedMetadata(current, edition, [], now).cover,
		current.cover,
	);
	const linked = reviewedMetadata(current, edition, [], now, true);
	assert.equal(linked.cover.image, edition.image);
	const refreshed = reviewedMetadata(
		linked,
		{ ...candidate, id: "2" },
		[],
		now,
	);
	assert.equal(refreshed.cover.id, "1");
	assert.equal(refreshed.metadata.id, "2");
});

import { editionGroups } from "../src/features/metadata/edition-groups.ts";

test("group matching editions without merging other authors or anonymous titles", () => {
	const first = {
		...candidate,
		title: "Assassin’s Apprentice",
		author: "Robin Hobb",
	};
	const second = {
		...first,
		id: "b",
		title: "  ASSASSIN'S  apprentice ",
		isbn: "9780140328721",
	};
	const groups = editionGroups([
		first,
		second,
		first,
		{ ...first, id: "c", author: "Other" },
		{ ...first, id: "d", author: "" },
		{ ...first, id: "e", author: "" },
	]);
	assert.deepEqual(
		groups.map((g) => g.length),
		[2, 1, 1, 1],
	);
	assert.equal(groups[0][1].isbn, second.isbn);
});

import { libraryMatch } from "../src/features/metadata/catalogue-match.ts";

test("catalogue results match existing library records by ISBN or title and author", () => {
	const record = {
		...emptyBook,
		id: "saved",
		title: "Assassin’s Apprentice",
		author: "Robin Hobb",
		isbn: "9780306406157",
		createdAt: "",
	};
	const sameIsbn = {
		...candidate,
		title: "Different edition title",
		author: "Different author",
		isbn: "978-0-306-40615-7",
	};
	assert.equal(libraryMatch(sameIsbn, [record], [])?.book.id, "saved");
	assert.equal(libraryMatch(sameIsbn, [], [record])?.archived, true);
	assert.equal(libraryMatch(sameIsbn, [record], [], "saved"), undefined);
	const sameWork = {
		...candidate,
		title: "  assassin's apprentice ",
		author: "",
		isbn: "",
	};
	assert.equal(libraryMatch(sameWork, [record], []), undefined);
	const sameTitleAuthor = {
		...candidate,
		title: "  ASSASSIN’S   APPRENTICE ",
		author: "robin hobb",
		isbn: "",
	};
	assert.equal(libraryMatch(sameTitleAuthor, [record], [])?.book.id, "saved");
	assert.equal(
		libraryMatch(
			{ ...sameTitleAuthor, author: "Another Writer" },
			[record],
			[],
		),
		undefined,
	);
	assert.equal(
		libraryMatch({ ...candidate, title: "New", author: "", isbn: "" }, [], []),
		undefined,
	);
});

test("catalogue matches prefer exact editions across active and archived books", () => {
	const saved = {
		...emptyBook,
		id: "saved",
		title: "Book",
		author: "Author",
		isbn: "9780306406157",
	};
	const other = { ...saved, id: "other", isbn: "9780140328721" };
	const unknown = { ...saved, id: "unknown", isbn: "" };
	assert.equal(libraryMatch(saved, [other], []), undefined);
	assert.equal(libraryMatch(saved, [other, saved], [])?.book.id, "saved");
	assert.deepEqual(libraryMatch(saved, [unknown], [saved]), {
		book: saved,
		archived: true,
	});
	assert.equal(libraryMatch(saved, [unknown], [])?.book.id, "unknown");
});
