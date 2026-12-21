import { createContext, useContext } from "react";
import type { NewBook } from "@/backend/book-repository";
import type { Goal } from "../goals/goal-model";
import type { Book, BookInput } from "./book-model";
export type Wish = { id: string; title: string; priority: string };
export type Collection = {
	archived: Book[];
	wishes: Wish[];
	archive: (book: Book, restore: boolean) => Promise<void>;
	remove?: (book: Book) => Promise<void>;
	addWish: (title: string, priority: string) => Promise<void>;
	changeWish: (wish: Wish, priority?: string) => Promise<void>;
	importRows: (rows: (NewBook & { kind: string })[]) => Promise<void>;
};
export type LibraryState = {
	books: Book[];
	goals?: Goal[];
	saveGoal?: (year: number, target: number | null) => Promise<void>;
	collection?: Collection;
	drafts: Record<string, BookInput>;
	setDraft: (key: string, draft: BookInput | undefined) => void;
	reloadBooks?: () => Promise<boolean>;
	persistent?: boolean;
	sync?: {
		lastSync: number;
		error: string;
		refreshing: boolean;
		cached: boolean;
		readOnly: boolean;
		writing: boolean;
	};
	saving?: boolean;
	saveBook: (
		input: BookInput,
		id?: string,
		version?: number,
	) => string | Promise<string>;
	updateBook: (
		id: string,
		patch: Partial<BookInput>,
		version?: number,
	) => Book | Promise<Book>;
};
export const LibraryContext = createContext<LibraryState | null>(null);
export function useLibrary() {
	const value = useContext(LibraryContext);
	if (!value) throw new Error("LibraryProvider is required");
	return value;
}
/** For shared presentational components that also render in Storybook. */
export function useOptionalLibrary() {
	return useContext(LibraryContext);
}
