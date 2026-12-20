import assert from "node:assert/strict";
import test from "node:test";
import { emptyBook } from "../src/features/library/book-model.ts";
import {
	autoMapCsvColumns,
	exportCollection,
	mapCsvTable,
	readCollection,
	readCsvTable,
	reviewCollection,
} from "../src/features/library/portability.ts";

const book = {
	...emptyBook,
	title: "=1+2",
	author: 'Someone, "Jr."',
	notes: "\r\n漢字\n'notes",
	progress: "0",
	isbn: "0306406152",
	started: "2024-02-29",
	cover: { source: "Upload", path: "secret" },
	id: "private-id",
};
const wish = { id: "private-id", title: "'@series", priority: "High" };
for (const csv of [true, false]) {
	test((csv ? "CSV" : "JSON") + " round trip", () => {
		const text = exportCollection(
			[book],
			[{ ...emptyBook, title: "Archived" }],
			[wish],
			csv,
		);
		assert.doesNotMatch(text, /secret|private-id/);
		if (csv) assert.match(text, /"'=1\+2"/);
		const { rows, issues } = reviewCollection(
			readCollection(text, csv),
			[],
			[],
		);
		assert.deepEqual(issues, []);
		assert.equal(rows[0].notes, book.notes);
		assert.equal(rows[0].progress, 0);
		assert.equal(rows[0].title, book.title);
		assert.equal(rows[0].author, book.author);
		assert.ok(rows[1].archived_at);
		assert.equal(rows[2].title, wish.title);
	});
}
test("reject malformed or ambiguous files", () => {
	for (const text of [
		'title\n"unclosed',
		"title,author\nOne",
		"id,title\nx,y",
		"title,title\nx,y",
		'title\n"bad"quote',
	])
		assert.throws(() => readCollection(text, true));
	assert.throws(() => readCollection("{}", false));
});
test("report every invalid record and duplicate, including archived ISBN equivalents", () => {
	const records = [
		{ isbn: "9780306406157" },
		{ started: "2026-02-29" },
		{ reading: "Maybe" },
		{ progress: "101", progressUnit: "percent" },
		{ rating: 3 },
		{ user_id: "owner" },
		{ kind: "series", title: wish.title },
		{ title: "Solo" },
		{ title: "solo" },
	].map((row) => ({ title: "Example", ...row }));
	const result = reviewCollection(records, [book], [wish]);
	assert.equal(result.issues.length, 8);
	assert.match(result.issues[0], /ISBN/);
	assert.equal(result.rows.length, 1);
	assert.equal(result.duplicates.length, 3);
	assert.equal(result.duplicates[0].kind, "book");
	assert.equal(result.duplicates[0].incoming.title, "Example");
	assert.equal(result.duplicates[0].existing?.title, "=1+2");
	assert.ok(result.duplicates[0].matches[0].includes("ISBN"));
	assert.equal(result.duplicates[1].kind, "series");
	assert.equal(result.duplicates[2].kind, "book");
	assert.deepEqual(result.duplicates[2].matches, ["title solo"]);
});
test("map custom CSV headings and ignore unmapped columns", () => {
	const table = readCsvTable(
		"Book,Writer,Shelf,Secret\nNew Book,New Writer,Owned,hidden\nSecond,Other,Want to Buy,hidden\n",
	);
	const empty = autoMapCsvColumns(table.headers);
	assert.deepEqual(empty, {
		Book: "",
		Writer: "",
		Shelf: "",
		Secret: "",
	});
	assert.throws(() => mapCsvTable(table, empty), /Title/);
	const mapped = mapCsvTable(table, {
		Book: "title",
		Writer: "author",
		Shelf: "ownership",
		Secret: "",
	});
	assert.deepEqual(mapped, [
		{ title: "New Book", author: "New Writer", ownership: "Owned" },
		{ title: "Second", author: "Other", ownership: "Want to Buy" },
	]);
	const exported = readCsvTable("title,notes,extra\nOne,Note,Ignored");
	assert.deepEqual(autoMapCsvColumns(exported.headers), {
		title: "title",
		notes: "notes",
		extra: "",
	});
	assert.throws(
		() => mapCsvTable(exported, { title: "title", notes: "title" }),
		/only one column/,
	);
	assert.throws(() => mapCsvTable(exported, { title: "unknown" }), /supported/);
	for (const invalid of [
		"",
		"title,title\nOne,Two",
		"title,\nOne,Two",
		"title\n",
	])
		assert.throws(() => readCsvTable(invalid));
});
test("duplicate comparison distinguishes series and in-file records", () => {
	const series = reviewCollection(
		[
			{ kind: "series", title: "'@series", priority: "High" },
			{ kind: "series", title: "Fresh", priority: "Normal" },
			{ kind: "series", title: "fresh", priority: "Low" },
		],
		[],
		[],
	);
	assert.equal(series.rows.length, 2);
	assert.equal(series.duplicates.length, 1);
	assert.equal(series.duplicates[0].incoming.priority, "Low");
	assert.equal(series.duplicates[0].existing?.priority, "Normal");
	assert.deepEqual(series.duplicates[0].matches, ["series title"]);
	const wishMatch = reviewCollection(
		[{ kind: "series", title: wish.title, priority: "High" }],
		[],
		[wish],
	);
	assert.equal(wishMatch.duplicates[0].existing?.title, wish.title);
});
