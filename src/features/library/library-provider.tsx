import { type ReactNode, useState } from "react";
import type { Goal } from "../goals/goal-model";
import { type Book, type BookInput, cleanBook } from "./book-model";
import { LibraryContext } from "./library-context";
export function LibraryProvider({ children }: { children: ReactNode }) {
	const [goals, setGoals] = useState<Goal[]>([]);
	const [books, setBooks] = useState<Book[]>([]);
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
