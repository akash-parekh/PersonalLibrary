import { type ReactNode, useState } from "react";
import type { Goal } from "../goals/goal-model";
import { seriesKey } from "../wishlist/series-model";
import { type Book, type BookInput, cleanBook } from "./book-model";
import { LibraryContext, type Wish } from "./library-context";
export function LibraryProvider({ children }: { children: ReactNode }) {
	const [goals, setGoals] = useState<Goal[]>([]);
	const [books, setBooks] = useState<Book[]>([]);
	const [archived, setArchived] = useState<Book[]>([]);
	const [wishes, setWishes] = useState<Wish[]>([]);
	const [drafts, setDrafts] = useState<Record<string, BookInput>>({});
	function setDraft(key: string, draft: BookInput | undefined) {
		if (draft && !navigator.onLine) return;
		setDrafts((previous) => {
			const next = { ...previous };
			if (draft) next[key] = draft;
			else delete next[key];
			return next;
		});
	}
	function saveBook(input: BookInput, id?: string) {
		if (!navigator.onLine) throw new Error("Changes are paused while offline.");
		const bookId = id ?? crypto.randomUUID();
		setBooks((previous) =>
			id
				? previous.map((book) =>
						book.id === id ? { ...book, ...cleanBook(input) } : book,
					)
				: [
						...previous,
						{
							...cleanBook(input),
							id: bookId,
							createdAt: new Date().toISOString(),
						},
					],
		);
		return bookId;
	}
	function updateBook(id: string, patch: Partial<BookInput>) {
		if (!navigator.onLine) throw new Error("Changes are paused while offline.");
		const existing = books.find((book) => book.id === id);
		if (!existing) throw new Error("Book not found.");
		setBooks((previous) =>
			previous.map((book) => (book.id === id ? { ...book, ...patch } : book)),
		);
		return { ...existing, ...patch };
	}
	return (
		<LibraryContext
			value={{
				books,
				goals,
				collection: {
					archived,
					wishes,
					archive: async (book, restore) => {
						if (!navigator.onLine)
							throw new Error("Changes are paused while offline.");
						if (restore) {
							setArchived((previous) =>
								previous.filter((item) => item.id !== book.id),
							);
							setBooks((previous) =>
								previous.some((item) => item.id === book.id)
									? previous
									: [...previous, book],
							);
						} else {
							setBooks((previous) =>
								previous.filter((item) => item.id !== book.id),
							);
							setArchived((previous) =>
								previous.some((item) => item.id === book.id)
									? previous
									: [...previous, book],
							);
						}
					},
					remove: async (book) => {
						if (!navigator.onLine)
							throw new Error("Changes are paused while offline.");
						setBooks((previous) =>
							previous.filter((item) => item.id !== book.id),
						);
						setArchived((previous) =>
							previous.filter((item) => item.id !== book.id),
						);
					},
					addWish: async (title, priority) => {
						if (!navigator.onLine)
							throw new Error("Changes are paused while offline.");
						const cleanTitle = title.trim().replace(/\s+/g, " ");
						const key = seriesKey(cleanTitle);
						if (!key) throw new Error("Enter a series title.");
						if (wishes.some((wish) => seriesKey(wish.title) === key))
							throw new Error("This series is already on your wishlist.");
						setWishes((previous) => [
							...previous,
							{ id: crypto.randomUUID(), title: cleanTitle, priority },
						]);
					},
					changeWish: async (wish, priority) => {
						if (!navigator.onLine)
							throw new Error("Changes are paused while offline.");
						setWishes((previous) =>
							priority
								? previous.map((item) =>
										item.id === wish.id && item.priority === wish.priority
											? { ...item, priority }
											: item,
									)
								: previous.filter((item) => item.id !== wish.id),
						);
					},
					importRows: async () => {
						throw new Error("Import is unavailable in preview.");
					},
				},
				saveGoal: async (year, target) => {
					if (!navigator.onLine) throw new Error("Offline.");
					setGoals((prev) => [
						...prev.filter((g) => g.year !== year),
						...(target ? [{ year, target }] : []),
					]);
				},
				drafts,
				setDraft,
				saveBook,
				updateBook,
			}}
		>
			{children}
		</LibraryContext>
	);
}
