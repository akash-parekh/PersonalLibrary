import type { Candidate } from "../../../supabase/functions/metadata-lookup/providers.ts";
import { type Book, isbnIdentity } from "../library/book-model.ts";

const normalize = (value: string) =>
	value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Finds an existing library record for a catalogue edition.
 * ISBN wins when both sides have one; otherwise title and author must both match.
 */
export function libraryMatch(
	candidate: Pick<Candidate, "title" | "author" | "isbn">,
	books: Book[],
	archived: Book[],
	editingId?: string,
) {
	const code = candidate.isbn ? isbnIdentity(candidate.isbn) : "";
	const title = normalize(candidate.title);
	const author = normalize(candidate.author ?? "");
	function find(matches: (book: Book) => boolean) {
		const eligible = (book: Book) => book.id !== editingId && matches(book);
		const active = books.find(eligible);
		if (active) return { book: active, archived: false };
		const hidden = archived.find(eligible);
		if (hidden) return { book: hidden, archived: true };
	}
	if (code) {
		const exact = find((book) => isbnIdentity(book.isbn) === code);
		if (exact) return exact;
	}
	if (!author) return undefined;
	return find(
		(book) =>
			(!code || !isbnIdentity(book.isbn)) &&
			normalize(book.title) === title &&
			normalize(book.author) === author,
	);
}
