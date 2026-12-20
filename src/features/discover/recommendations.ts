import type { Book } from "../library/book-model.ts";

const weights = {
	genre: 30,
	author: 25,
	series: 20,
	rating: 15,
	popularity: 5,
	recency: 5,
};
const key = (value: string) => value.trim().toLowerCase();
const parts = (value: string) =>
	value
		.split(/[,;]/)
		.map((v) => v.trim())
		.filter(Boolean);

export function recommendations(books: Book[], year: number) {
	const genres = new Set<string>(),
		authors = new Set<string>(),
		series = new Set<string>();
	for (const book of books) {
		if (book.reading !== "Read" || (book.rating && Number(book.rating) < 3))
			continue;
		for (const genre of parts(book.genre)) genres.add(key(genre));
		for (const author of parts(book.author)) authors.add(key(author));
		if (book.series.trim()) series.add(key(book.series));
	}
	const personalized = genres.size + authors.size + series.size > 0;
	const picks = books
		.filter((b) => b.reading === "Want to Read" || b.reading === "Untracked")
		.map((book) => {
			const reasons: string[] = [];
			const wanted = book.reading === "Want to Read";
			let score = 0;
			if (personalized) {
				const genre = parts(book.genre).find((g) => genres.has(key(g)));
				const author = parts(book.author).find((a) => authors.has(key(a)));
				if (genre) {
					score += weights.genre;
					reasons.push("You’ve read " + genre + " before.");
				}
				if (author) {
					score += weights.author;
					reasons.push("You’ve read work by " + author + ".");
				}
				if (series.has(key(book.series))) {
					score += weights.series;
					reasons.push("You’ve read another book in " + book.series + ".");
				}
				const meta = book.metadata;
				if (meta) {
					const {
						communityRating: rating,
						ratingsCount: count,
						published,
					} = meta;
					if (typeof rating === "number" && rating > 0 && rating <= 5) {
						score += (weights.rating * rating) / 5;
						reasons.push(
							meta.source +
								" readers rated it " +
								Number(rating.toFixed(2)) +
								" out of 5.",
						);
					}
					if (
						typeof count === "number" &&
						Number.isSafeInteger(count) &&
						count > 0
					) {
						score +=
							weights.popularity * Math.min(1, Math.log10(1 + count) / 5);
						reasons.push(
							count.toLocaleString() + " ratings on " + meta.source + ".",
						);
					}
					const publishedYear =
						typeof published === "string" && /^\d{4}(?:-|$)/.test(published)
							? Number(published.slice(0, 4))
							: 0;
					const age = year - publishedYear;
					if (age >= 0 && age < 10) {
						score += weights.recency * (1 - age / 10);
						reasons.push("Edition published in " + publishedYear + ".");
					}
				}
			}
			if (!reasons.length)
				reasons.push(
					wanted
						? "It’s on your Want to Read list."
						: "You haven’t tracked a reading status for this book yet.",
				);
			return { book, reasons, score, wanted };
		});
	picks.sort(
		(a, b) =>
			b.score - a.score ||
			Number(b.wanted) - Number(a.wanted) ||
			a.book.title.localeCompare(b.book.title) ||
			a.book.id.localeCompare(b.book.id),
	);
	return { personalized, picks };
}
