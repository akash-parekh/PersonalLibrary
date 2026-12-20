import assert from "node:assert/strict";
import test from "node:test";
import {
	cleanBook,
	emptyBook,
	normalizeIsbn,
	validateBook,
	validIsbn,
} from "./book-model.ts";

const draft = (patch = {}) => ({ ...emptyBook, title: "A book", ...patch });
test("empty startup defaults do not invent reading or ownership", () => {
	assert.equal(emptyBook.title, "");
	assert.equal(emptyBook.ownership, "Not Owned");
	assert.equal(emptyBook.reading, "Untracked");
	assert.equal(emptyBook.progress, "");
	assert.equal(validateBook(emptyBook, []).title, "Enter a book title.");
	assert.deepEqual(validateBook(draft(), []), {});
});
test("ISBN-10/13 checksums accept separators and reject invalid values", () => {
	for (const isbn of ["978-0-306-40615-7", "0-306-40615-2", "0-8044-2957-X"])
		assert.equal(validIsbn(isbn), true, isbn);
	for (const isbn of ["9780306406158", "0306406153", "123", "9780000000000"])
		assert.equal(validIsbn(isbn), false, isbn);
	assert.equal(normalizeIsbn(" 0-8044-2957-x "), "080442957X");
});
test("duplicate ISBN blocks add but permits editing the same record", () => {
	const input = draft({ isbn: "978-0-306-40615-7" });
	const book = { ...input, id: "one", createdAt: "" };
	assert.ok(validateBook(draft({ isbn: "9780306406157" }), [book]).isbn);
	assert.deepEqual(validateBook(input, [book], "one"), {});
});
test("progress accepts unknown/zero and rejects overflow, fractions and unsafe numbers", () => {
	assert.deepEqual(validateBook(draft({ progress: "0" }), []), {});
	for (const progress of ["-1", "1.5", "9007199254740992"])
		assert.ok(validateBook(draft({ progress }), []).progress);
	assert.ok(
		validateBook(draft({ progress: "101", totalPages: "100" }), []).progress,
	);
	assert.ok(validateBook(draft({ totalPages: "0" }), []).totalPages);
	assert.deepEqual(
		validateBook(
			draft({ progressUnit: "percent", progress: "80", totalPages: "50" }),
			[],
		),
		{},
	);
	assert.ok(
		validateBook(draft({ progressUnit: "percent", progress: "101" }), [])
			.progress,
	);
});
test("date and rating bounds preserve unknown metadata", () => {
	assert.ok(
		validateBook(draft({ started: "2026-12-10", finished: "2026-12-09" }), [])
			.finished,
	);
	assert.ok(validateBook(draft({ rating: "6" }), []).rating);
	assert.deepEqual(validateBook(draft({ rating: "5" }), []), {});
});
test("cleaning keeps ownership, reading, notes and progress independent", () => {
	const input = draft({
		title: "  A book  ",
		ownership: "Want to Buy",
		reading: "Read",
		notes: " Private note ",
		progress: "",
	});
	const clean = cleanBook(input);
	assert.equal(clean.title, "A book");
	assert.equal(clean.ownership, "Want to Buy");
	assert.equal(clean.reading, "Read");
	assert.equal(clean.notes, " Private note ");
	assert.equal(clean.progress, "");
	assert.equal(input.title, "  A book  ");
});

test("duplicate title and author use the existing logical record", () => {
	const input = draft({ author: "Example Author" });
	const existing = { ...input, id: "same", createdAt: "" };
	assert.ok(
		validateBook({ ...input, title: " a BOOK ", author: "example author" }, [
			existing,
		]).title,
	);
	assert.deepEqual(validateBook(input, [existing], "same"), {});
});
