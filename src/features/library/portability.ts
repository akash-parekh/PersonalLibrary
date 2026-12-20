import { toStoredBook } from "../../backend/book-mapper.ts";
import {
	type Book,
	type BookInput,
	emptyBook,
	isbnIdentity,
	ownershipOptions,
	priorityOptions,
	readingOptions,
	validateBook,
} from "./book-model.ts";
import type { Wish } from "./library-context";

const fields = Object.keys(emptyBook) as (keyof typeof emptyBook)[];
const columns = ["kind", ...fields, "archived"];
export const collectionColumns = columns;
export const columnLabels: Record<string, string> = {
	kind: "Record type",
	archived: "Archived",
	title: "Title",
	author: "Author",
	isbn: "ISBN",
	genre: "Genre",
	series: "Series",
	ownership: "Ownership",
	reading: "Reading status",
	priority: "Purchase priority",
	progress: "Progress",
	progressUnit: "Progress unit",
	totalPages: "Total pages",
	rating: "Rating",
	notes: "Private notes",
	started: "Started date",
	finished: "Finished date",
};
const dangerous = /^(?:'|[\t\r\n]|\s*[=+@\-＝＋＠－])/u;
function quote(value: string) {
	const safe = dangerous.test(value) ? "'" + value : value;
	return '"' + safe.replaceAll('"', '""') + '"';
}

export function exportCollection(
	books: Book[],
	archived: Book[],
	wishes: Wish[],
	csv: boolean,
) {
	function bookRow(book: Book, hidden: boolean) {
		return {
			kind: "book",
			...Object.fromEntries(fields.map((key) => [key, book[key]])),
			archived: String(hidden),
		};
	}
	const rows: Record<string, string>[] = [
		...books.map((b) => bookRow(b, false)),
		...archived.map((b) => bookRow(b, true)),
		...wishes.map(({ title, priority }) => ({
			kind: "series",
			title,
			priority,
		})),
	];
	if (!csv) return JSON.stringify(rows, null, 2);
	return [columns, ...rows.map((row) => columns.map((key) => row[key] ?? ""))]
		.map((row) => row.map(quote).join(","))
		.join("\r\n");
}

function parseCsv(text: string) {
	const rows: string[][] = [];
	let row: string[] = [],
		value = "",
		quoted = false,
		closed = false;
	for (let i = 0; i <= text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === undefined) throw new Error("Unclosed quoted CSV field.");
			if (c !== '"') value += c;
			else if (text[i + 1] === '"') {
				value += '"';
				i++;
			} else {
				quoted = false;
				closed = true;
			}
		} else if (c === undefined || c === "," || c === "\n" || c === "\r") {
			row.push(
				value.startsWith("'") && dangerous.test(value.slice(1))
					? value.slice(1)
					: value,
			);
			value = "";
			closed = false;
			if (c !== ",") {
				if (row.length !== 1 || row[0] !== "") rows.push(row);
				row = [];
				if (c === "\r" && text[i + 1] === "\n") i++;
			}
		} else if (closed)
			throw new Error("Unexpected text after a closing quote.");
		else if (c === '"') {
			if (value) throw new Error("Unexpected quote in CSV.");
			quoted = true;
		} else value += c;
	}
	const header = rows.shift() ?? [];
	const records = rows.map((values, index) => {
		if (values.length !== header.length)
			throw new Error("Wrong number of fields in record " + (index + 1) + ".");
		return Object.fromEntries(header.map((field, i) => [field, values[i]]));
	});
	return { header, records };
}
function readCsv(text: string) {
	const { header, records } = parseCsv(text);
	if (
		!header.includes("title") ||
		new Set(header).size !== header.length ||
		header.some((field) => !columns.includes(field))
	)
		throw new Error(
			"Use unique Folio column names including title. Export CSV for a template.",
		);
	return records;
}
/** Raw CSV table for the column-mapping step. Headings may use any unique label. */
export function readCsvTable(text: string) {
	const { header, records } = parseCsv(text);
	if (!header.length || header.some((heading) => !heading.trim()))
		throw new Error("Include a header row with a name for every column.");
	if (new Set(header).size !== header.length)
		throw new Error("Use unique CSV column headings.");
	if (!records.length) throw new Error("Expected a non-empty list of records.");
	return { headers: header, rows: records };
}
/** Preselect exact or simple-normalised Folio column names; others start ignored. */
export function autoMapCsvColumns(headers: readonly string[]) {
	const byNormalized = new Map(
		columns.map((column) => [column.toLowerCase(), column]),
	);
	const used = new Set<string>();
	const mapping: Record<string, string> = {};
	for (const header of headers) {
		const target = byNormalized.get(
			header.toLowerCase().replaceAll(/[^a-z0-9]/g, ""),
		);
		if (target && !used.has(target)) {
			used.add(target);
			mapping[header] = target;
		} else mapping[header] = "";
	}
	return mapping;
}
export function mapCsvTable(
	table: { headers: string[]; rows: Record<string, string>[] },
	mapping: Record<string, string>,
) {
	const targets = new Set<string>();
	for (const header of table.headers) {
		const target = mapping[header] ?? "";
		if (!target) continue;
		if (!columns.includes(target))
			throw new Error("Choose a supported field for “" + header + "”.");
		if (targets.has(target))
			throw new Error(
				"Map only one column to " + (columnLabels[target] ?? target) + ".",
			);
		targets.add(target);
	}
	if (!targets.has("title")) throw new Error("Map one column to Title.");
	return table.rows.map((row) => {
		const mapped: Record<string, string> = {};
		for (const header of table.headers) {
			const target = mapping[header];
			if (target) mapped[target] = row[header] ?? "";
		}
		return mapped;
	});
}

export function readCollection(text: string, csv: boolean) {
	const source = text.replace(/^\uFEFF/, "");
	const data: unknown = csv ? readCsv(source) : JSON.parse(source);
	if (!Array.isArray(data) || !data.length)
		throw new Error("Expected a non-empty list of records.");
	return data as unknown[];
}
function validDate(value: string) {
	return (
		!value ||
		(/^(?!0000)\d{4}-\d\d-\d\d$/.test(value) &&
			Number.isFinite(Date.parse(value)) &&
			new Date(value).toISOString().slice(0, 10) === value)
	);
}
function parseRecord(raw: unknown) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw))
		throw new Error("Expected a record.");
	for (const [key, value] of Object.entries(raw)) {
		if (
			!columns.includes(key) ||
			typeof value !== "string" ||
			value.includes("\u0000")
		)
			throw new Error("Unexpected field or invalid text in " + key + ".");
	}
	const {
		kind = "book",
		archived = "false",
		...values
	} = raw as Record<string, string>;
	const book = { ...emptyBook, ...values };
	if (!book.title.trim() || !priorityOptions.includes(book.priority))
		throw new Error("Check title and priority.");
	if (kind === "series") {
		if (
			(archived && archived !== "false") ||
			Object.entries(values).some(
				([key, value]) => value && !["priority", "title"].includes(key),
			)
		)
			throw new Error("Series wishes accept only title and priority.");
		return { kind, title: book.title.trim(), priority: book.priority } as const;
	}
	if (kind !== "book" || !["false", "true", ""].includes(archived))
		throw new Error("Check kind and archived status.");
	if (
		!ownershipOptions.includes(book.ownership) ||
		!readingOptions.includes(book.reading) ||
		!["pages", "percent"].includes(book.progressUnit)
	)
		throw new Error("Check ownership, reading status and progress unit.");
	if (!validDate(book.started) || !validDate(book.finished))
		throw new Error("Use valid dates in YYYY-MM-DD format.");
	if ([book.progress, book.totalPages].some((v) => Number(v) > 2147483647))
		throw new Error("Page count is too large.");
	return { kind, book, archived: archived === "true" } as const;
}
export type DuplicateComparison = {
	index: number;
	kind: "book" | "series";
	incoming: {
		title: string;
		author?: string;
		isbn?: string;
		ownership?: string;
		reading?: string;
		priority?: string;
		notes?: string;
	};
	existing?: {
		title: string;
		author?: string;
		isbn?: string;
		ownership?: string;
		reading?: string;
		priority?: string;
		notes?: string;
	};
	matches: string[];
};
function summary(
	book: Pick<
		BookInput,
		"title" | "author" | "isbn" | "ownership" | "reading" | "priority" | "notes"
	>,
) {
	return {
		title: book.title,
		author: book.author,
		isbn: book.isbn,
		ownership: book.ownership,
		reading: book.reading,
		priority: book.priority,
		notes: book.notes,
	};
}
export function reviewCollection(
	records: unknown[],
	existing: Book[],
	wishes: Wish[],
) {
	const identities = new Map<string, BookInput>();
	const titles = new Map<string, { title: string; priority: string }>();
	function keys(book: BookInput) {
		const title = book.title.trim().toLowerCase();
		const author = book.author.trim().toLowerCase();
		const result: string[] = [];
		if (book.isbn) result.push("ISBN " + isbnIdentity(book.isbn));
		if (author)
			result.push("title and author " + JSON.stringify([title, author]));
		else if (!book.isbn) result.push("title " + title);
		return result;
	}
	for (const book of existing)
		for (const key of keys(book)) identities.set(key, book);
	for (const wish of wishes) titles.set(wish.title.trim().toLowerCase(), wish);
	const rows = [];
	const issues: string[] = [];
	const duplicates: DuplicateComparison[] = [];
	for (const [index, record] of records.entries()) {
		try {
			const item = parseRecord(record);
			if (item.kind === "series") {
				const key = item.title.toLowerCase();
				const same = titles.get(key);
				if (same) {
					duplicates.push({
						index,
						kind: "series",
						incoming: {
							title: item.title,
							priority: item.priority,
						},
						existing: { title: same.title, priority: same.priority },
						matches: ["series title"],
					});
					throw new Error("Duplicate series wish.");
				}
				titles.set(key, item);
				rows.push(item);
			} else {
				const { book, archived } = item;
				const error = Object.values(validateBook(book, []))[0];
				if (error) throw new Error(error);
				const identity = keys(book);
				const duplicate = identity.find((key) => identities.has(key));
				if (duplicate) {
					const match = identities.get(duplicate);
					duplicates.push({
						index,
						kind: "book",
						incoming: summary(book),
						...(match ? { existing: summary(match) } : {}),
						matches: identity.filter((key) => identities.has(key)),
					});
					throw new Error(
						"Duplicate " +
							duplicate +
							". Check this file, your library and archive.",
					);
				}
				for (const key of identity) identities.set(key, book);
				rows.push({
					...toStoredBook(book),
					kind: "book",
					archived_at: archived ? new Date().toISOString() : null,
				});
			}
		} catch (err) {
			issues.push(
				"Record " +
					(index + 1) +
					": " +
					(err instanceof Error ? err.message : "Invalid record."),
			);
		}
	}
	return { rows, issues, duplicates };
}
