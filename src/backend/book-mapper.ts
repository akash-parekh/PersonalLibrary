import type {
	Book,
	BookInput,
	SavedCover,
} from "../features/library/book-model.ts";
import { cleanBook } from "../features/library/book-model.ts";
import type { NewBook, StoredBook } from "./book-repository";
export function toStoredBook(input: BookInput): NewBook {
	const b = cleanBook(input);
	if (b.cover?.source === "Draft")
		throw new Error("Upload the selected cover before saving.");
	return {
		cover: b.cover ? { ...b.cover } : null,
		...(b.metadata ? { metadata: { ...b.metadata } } : {}),
		title: b.title,
		author: b.author,
		isbn: b.isbn || null,
		genre: b.genre,
		series: b.series,
		ownership: b.ownership,
		reading: b.reading,
		priority: b.priority,
		progress: b.progress === "" ? null : Number(b.progress),
		progress_unit: b.progressUnit,
		total_pages: b.totalPages === "" ? null : Number(b.totalPages),
		rating: b.rating === "" ? null : Number(b.rating),
		notes: b.notes,
		started: b.started || null,
		finished: b.finished || null,
	};
}
export function fromStoredBook(b: StoredBook): Book {
	return {
		...(b.cover ? { cover: b.cover as unknown as SavedCover } : {}),
		...(b.metadata
			? {
					metadata: b.metadata as unknown as NonNullable<BookInput["metadata"]>,
				}
			: {}),
		id: b.id,
		createdAt: b.created_at,
		version: b.version,
		title: b.title,
		author: b.author,
		isbn: b.isbn ?? "",
		genre: b.genre,
		series: b.series,
		ownership: b.ownership as BookInput["ownership"],
		reading: b.reading as BookInput["reading"],
		priority: b.priority as BookInput["priority"],
		progress: b.progress === null ? "" : String(b.progress),
		progressUnit: b.progress_unit as BookInput["progressUnit"],
		totalPages: b.total_pages === null ? "" : String(b.total_pages),
		rating: b.rating === null ? "" : String(b.rating),
		notes: b.notes,
		started: b.started ?? "",
		finished: b.finished ?? "",
	};
}
