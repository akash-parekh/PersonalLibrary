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
	const matches = (book: Book) =>
		book.id !== editingId &&
		((Boolean(code) && isbnIdentity(book.isbn) === code) ||
			(Boolean(author) &&
				normalize(book.title) === title &&
				normalize(book.author) === author));
	const active = books.find(matches);
	if (active) return { book: active, archived: false };
	const hidden = archived.find(matches);
	if (hidden) return { book: hidden, archived: true };
	return undefined;
}
