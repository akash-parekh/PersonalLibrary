const normalize = (label: string) =>
	label
		.trim()
		.replace(/\s+/g, " ")
		.replace(/^self[ -]help$/i, "Self-Help");

export function genreTags(raw: string) {
	const tags = new Map<string, string>();
	for (const part of raw.split(/[,;|]/)) {
		const label = normalize(part);
		if (label && !tags.has(label.toLowerCase()))
			tags.set(label.toLowerCase(), label);
	}
	return tags;
}

export function genreOptions(books: ReadonlyArray<{ genre: string }>) {
	const options = new Map<string, { label: string; count: number }>();
	for (const book of books)
		for (const [key, label] of genreTags(book.genre)) {
			const option = options.get(key);
			if (option) option.count++;
			else options.set(key, { label, count: 1 });
		}
	return [...options.values()].sort(
		(a, b) => b.count - a.count || a.label.localeCompare(b.label),
	);
}
