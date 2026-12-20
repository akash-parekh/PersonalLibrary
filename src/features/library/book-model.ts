export type MetadataAttribution = {
	communityRating?: number;
	ratingsCount?: number;
	published?: string;
	/** Edition attribution shown after review; not separate editable book fields. */
	publisher?: string;
	format?: string;
	language?: string;
	source: "Hardcover" | "Google Books";
	id: string;
	url: string;
	retrievedAt: string;
	title: string;
	author: string;
	isbn: string;
	totalPages: string;
	genre: string;
	series: string;
};
export const ownershipOptions = ["Owned", "Want to Buy", "Not Owned"] as const;
export const readingOptions = [
	"Untracked",
	"Want to Read",
	"Reading",
	"Read",
	"On Hold",
	"Did Not Finish",
] as const;
export const priorityOptions = ["High", "Normal", "Low"] as const;
export type SavedCover =
	| { source: "Upload"; path: string }
	| (Pick<MetadataAttribution, "source" | "id" | "url"> & { image: string });
export type BookInput = {
	cover?: SavedCover | { source: "Draft"; file: File };
	metadata?: MetadataAttribution;
	title: string;
	author: string;
	isbn: string;
	genre: string;
	series: string;
	ownership: (typeof ownershipOptions)[number];
	reading: (typeof readingOptions)[number];
	priority: (typeof priorityOptions)[number];
	progress: string;
	progressUnit: "pages" | "percent";
	totalPages: string;
	rating: string;
	notes: string;
	started: string;
	finished: string;
};
export type Book = BookInput & {
	id: string;
	createdAt: string;
	version?: number;
};
export const emptyBook: BookInput = {
	title: "",
	author: "",
	isbn: "",
	genre: "",
	series: "",
	ownership: "Not Owned",
	reading: "Untracked",
	priority: "Normal",
	progress: "",
	progressUnit: "pages",
	totalPages: "",
	rating: "",
	notes: "",
	started: "",
	finished: "",
};
export function normalizeIsbn(value: string) {
	return value.replace(/[\s-]/g, "").toUpperCase();
}
export function isbnIdentity(value: string) {
	const isbn = normalizeIsbn(value);
	if (isbn.length !== 10) return isbn;
	const base = `978${isbn.slice(0, 9)}`;
	const total = [...base].reduce(
		(sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1),
		0,
	);
	return `${base}${(10 - (total % 10)) % 10}`;
}
export function validIsbn(value: string) {
	const isbn = normalizeIsbn(value);
	if (/^\d{9}[\dX]$/.test(isbn))
		return (
			Array.from(isbn).reduce(
				(sum, digit, index) =>
					sum + (digit === "X" ? 10 : Number(digit)) * (10 - index),
				0,
			) %
				11 ===
			0
		);
	if (/^97[89]\d{10}$/.test(isbn))
		return (
			Array.from(isbn).reduce(
				(sum, digit, index) => sum + Number(digit) * (index % 2 === 0 ? 1 : 3),
				0,
			) %
				10 ===
			0
		);
	return false;
}
export function validateBook(
	input: BookInput,
	books: Book[],
	editingId?: string,
) {
	const errors: Partial<Record<keyof BookInput, string>> = {};
	if (!input.title.trim()) errors.title = "Enter a book title.";
	if (
		input.title.trim() &&
		input.author.trim() &&
		books.some(
			(book) =>
				book.id !== editingId &&
				book.title.trim().toLowerCase() === input.title.trim().toLowerCase() &&
				book.author.trim().toLowerCase() === input.author.trim().toLowerCase(),
		)
	)
		errors.title =
			"A book with this title and author is already in your library. Edit the existing record.";
	if (input.isbn && !validIsbn(input.isbn))
		errors.isbn = "Enter a valid ISBN-10 or ISBN-13, or leave it empty.";
	if (
		input.isbn &&
		books.some(
			(book) =>
				book.id !== editingId &&
				isbnIdentity(book.isbn) === isbnIdentity(input.isbn),
		)
	)
		errors.isbn = "A book with this ISBN is already in your library.";
	for (const key of ["progress", "totalPages"] as const) {
		if (
			input[key] !== "" &&
			(!/^\d+$/.test(input[key]) ||
				!Number.isSafeInteger(Number(input[key])) ||
				Number(input[key]) < (key === "totalPages" ? 1 : 0))
		)
			errors[key] =
				key === "totalPages"
					? "Enter a positive whole number of pages."
					: "Enter a whole number of pages, zero or more.";
	}
	if (
		input.progress &&
		input.totalPages &&
		input.progressUnit === "pages" &&
		Number(input.progress) > Number(input.totalPages)
	)
		errors.progress = "Pages read cannot exceed total pages.";
	if (
		input.progressUnit === "percent" &&
		input.progress !== "" &&
		Number(input.progress) > 100
	)
		errors.progress = "Percentage must be between 0 and 100.";
	if (input.rating && !/^[1-5]$/.test(input.rating))
		errors.rating = "Choose a rating from 1 to 5, or leave it empty.";
	if (input.started && input.finished && input.finished < input.started)
		errors.finished = "Finish date cannot be before the start date.";
	return errors;
}
export function cleanBook(input: BookInput): BookInput {
	return {
		...input,
		title: input.title.trim(),
		author: input.author.trim(),
		genre: input.genre.trim(),
		series: input.series.trim(),
		isbn: normalizeIsbn(input.isbn),
	};
}
/**
 * Returns a whole-number reading percentage when it can be computed.
 * Total pages unknown yields null except for percentage-tracked books.
 */
export function progressPercent(
	progress: string,
	progressUnit: BookInput["progressUnit"],
	totalPages: string,
): number | null {
	if (progress === "" || !/^\d+$/.test(progress)) return null;
	const value = Number(progress);
	if (!Number.isSafeInteger(value)) return null;
	if (progressUnit === "percent") return Math.max(0, Math.min(100, value));
	if (totalPages === "" || !/^\d+$/.test(totalPages)) return null;
	const total = Number(totalPages);
	if (!Number.isSafeInteger(total) || total < 1) return null;
	return Math.max(0, Math.min(100, Math.round((value / total) * 100)));
}
export function progressSummary(
	input: Pick<BookInput, "progress" | "progressUnit" | "totalPages">,
): string {
	if (input.progress === "") return "No reading progress saved yet.";
	if (!/^\d+$/.test(input.progress))
		return "Reading progress needs a whole number.";
	const percent = progressPercent(
		input.progress,
		input.progressUnit,
		input.totalPages,
	);
	if (input.progressUnit === "percent") return `${input.progress}% read`;
	if (input.totalPages && /^\d+$/.test(input.totalPages))
		return `${input.progress} of ${input.totalPages} pages${
			percent === null ? "" : ` · ${percent}%`
		}`;
	return `${input.progress} pages read · total pages unknown`;
}
