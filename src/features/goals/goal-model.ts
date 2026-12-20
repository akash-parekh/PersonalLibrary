import type { Book } from "../library/book-model.ts";

export type Goal = { year: number; target: number };

export function localDay(date = new Date()) {
	return [
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, "0"),
		String(date.getDate()).padStart(2, "0"),
	].join("-");
}

export function goalProgress(activeBooks: Book[], today: string) {
	const year = today.slice(0, 4);
	const completed = activeBooks.filter(
		({ reading, finished }) =>
			reading === "Read" &&
			finished.startsWith(year + "-") &&
			finished <= today &&
			/^\d{4}-\d{2}-\d{2}$/.test(finished) &&
			Number.isFinite(Date.parse(finished)) &&
			new Date(finished).toISOString().slice(0, 10) === finished,
	);
	const undated = activeBooks.filter(
		(b) => b.reading === "Read" && !b.finished,
	);
	return { completed, undated };
}
