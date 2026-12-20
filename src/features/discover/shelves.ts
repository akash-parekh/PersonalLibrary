import type { Book } from "../library/book-model.ts";
import { genreTags } from "../library/genres.ts";
import type { Work } from "./top-rated.ts";

const key = (s: string) =>
	s
		.normalize("NFKC")
		.replace(/[’‘]/g, "'")
		.trim()
		.replace(/\s+/g, " ")
		.toLowerCase();
export function discoveryShelves(books: Book[], works: Work[]) {
	const authors = new Map<string, number>();
	const genres = new Map<string, { label: string; weight: number }>();
	const known = new Map<string, Set<string>>();
	for (const book of books) {
		const names = new Set(book.author.split(/[,;]/).map(key).filter(Boolean));
		const title = key(book.title);
		known.set(
			title,
			new Set([...(known.get(title) ?? []), ...(names.size ? names : [""])]),
		);
		if (
			book.reading === "Did Not Finish" ||
			(book.rating && Number(book.rating) < 3)
		)
			continue;
		const interest =
			1 +
			(book.reading === "Read" ? 2 : book.reading === "Reading" ? 1 : 0) +
			Math.max(0, Number(book.rating || 0) - 3);
		for (const name of names)
			authors.set(name, (authors.get(name) ?? 0) + interest);
		for (const [tag, label] of genreTags(book.genre)) {
			genres.set(tag, {
				label,
				weight: (genres.get(tag)?.weight ?? 0) + interest,
			});
		}
	}
	const ids = new Set<string>(),
		seen = new Set<string>();
	const candidates = works.filter((item) => {
		const title = key(item.title),
			names = item.author_name.map(key).filter(Boolean);
		const existing = known.get(title);
		const identity = JSON.stringify([title, ...names.sort()]);
		if (
			ids.has(item.key) ||
			seen.has(identity) ||
			(existing &&
				(!names.length ||
					existing.has("") ||
					names.some((name) => existing.has(name))))
		)
			return false;
		ids.add(item.key);
		seen.add(identity);
		return true;
	});
	const ranked = candidates
		.flatMap((item) => {
			const author = item.author_name
				.filter((name) => authors.has(key(name)))
				.sort(
					(a, b) => (authors.get(key(b)) ?? 0) - (authors.get(key(a)) ?? 0),
				)[0];
			const genre = item.subject
				?.flatMap((subject) => genres.get(key(subject)) ?? [])
				.sort((a, b) => b.weight - a.weight)[0];
			if (!author && !genre) return [];
			const score =
				(author ? 5 + Math.log2(1 + (authors.get(key(author)) ?? 0)) : 0) +
				(genre ? 1 + Math.log2(1 + genre.weight) : 0);
			const reason = author
				? "More by " + author
				: "From your " + genre?.label + " shelf";
			return [{ item, score, reason }];
		})
		.sort(
			(a, b) =>
				b.score - a.score || b.item.ratings_average - a.item.ratings_average,
		);
	// Give a second author a place before repeating the first.
	const featured = new Set<string>();
	const first = ranked.filter(({ item }) => {
		const name = key(item.author_name[0] || item.key);
		if (featured.has(name)) return false;
		featured.add(name);
		return true;
	});
	const matches = [...new Set([...first, ...ranked])].slice(
		0,
		Math.min(4, Math.max(0, candidates.length - 6)),
	);
	const suggested = new Set(matches.map((match) => match.item.key));
	return {
		matches,
		picks: candidates.filter((item) => !suggested.has(item.key)),
	};
}
