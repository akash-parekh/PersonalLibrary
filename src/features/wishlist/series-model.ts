import type { Book } from "../library/book-model.ts";

export type SeriesStatus = "empty" | "in-progress" | "complete";

export type SeriesProgress = {
	books: Book[];
	total: number;
	owned: number;
	wishlist: number;
	read: number;
	reading: number;
	status: SeriesStatus;
};

/** Compare series names without case, punctuation spacing or a leading article. */
export function seriesKey(title: string) {
	return title
		.normalize("NFKC")
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(/\s+/g, " ")
		.trim()
		.replace(/^the /, "");
}

export function bookSeriesKey(book: Pick<Book, "series" | "metadata">) {
	return seriesKey(book.series || book.metadata?.series || "");
}

export function booksInSeries(books: readonly Book[], title: string) {
	const key = seriesKey(title);
	if (!key) return [];
	return books
		.filter((book) => bookSeriesKey(book) === key)
		.sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}

export function seriesProgress(
	books: readonly Book[],
	title: string,
): SeriesProgress {
	const matching = booksInSeries(books, title);
	const read = matching.filter((book) => book.reading === "Read").length;
	const reading = matching.filter((book) => book.reading === "Reading").length;
	const total = matching.length;
	return {
		books: matching,
		total,
		owned: matching.filter((book) => book.ownership === "Owned").length,
		wishlist: matching.filter((book) => book.ownership === "Want to Buy")
			.length,
		read,
		reading,
		status: total === 0 ? "empty" : read === total ? "complete" : "in-progress",
	};
}

export function seriesStatusLabel(progress: SeriesProgress) {
	if (progress.status === "empty") return "No books added yet";
	if (progress.status === "complete") return "All books read";
	return `${progress.read} of ${progress.total} ${
		progress.total === 1 ? "book" : "books"
	} read`;
}

export function seriesStatusDetail(progress: SeriesProgress) {
	if (progress.total === 0)
		return "Add a book with this series name to start tracking it.";
	const parts = [`${progress.owned} owned`];
	if (progress.wishlist) parts.push(`${progress.wishlist} on wishlist`);
	if (progress.reading) parts.push(`${progress.reading} reading`);
	return parts.join(" · ");
}
