import {
	type Book,
	isbnIdentity,
	normalizeIsbn,
	validIsbn,
} from "../library/book-model.ts";

export function scannedIsbn(value: unknown) {
	if (typeof value !== "string") return "";
	const code = value.trim();
	// The Android scanner only reads the 13-digit Bookland barcode.
	return /^97[89]\d{10}$/.test(code) &&
		!code.startsWith("9790") &&
		validIsbn(code)
		? code
		: "";
}
export function isbnMatch(
	query: string,
	books: Book[],
	archived: Book[],
	editingId?: string,
) {
	const code = normalizeIsbn(query);
	if (!validIsbn(code)) return;
	const identity = isbnIdentity(code);
	const match = (book: Book) =>
		book.id !== editingId && isbnIdentity(book.isbn) === identity;
	const active = books.find(match);
	if (active) return { book: active, archived: false };
	const hidden = archived.find(match);
	if (hidden) return { book: hidden, archived: true };
}
export function scanFailure(error: unknown) {
	const reason = error instanceof Error ? error.message : String(error);
	if (/cancel|dismiss|abort/i.test(reason))
		return "Scan cancelled. Try again or enter an ISBN manually.";
	if (/permission|denied|authoriz/i.test(reason))
		return "Camera access is off. Allow camera access for Folio in Android settings or enter the ISBN manually.";
	return "Camera scan unavailable. Check camera access, try again or enter the ISBN manually.";
}
