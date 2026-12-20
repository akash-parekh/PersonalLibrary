export function providerImage(
	source: "Hardcover" | "Google Books",
	value: unknown,
	id: string,
) {
	if (typeof value !== "string" || value.length > 1024) return undefined;
	if (source === "Hardcover")
		return /^https:\/\/assets\.hardcover\.app\/[a-zA-Z0-9_./%-]+$/.test(value)
			? value
			: undefined;
	const image = value.replace(/^http:/, "https:");
	if (
		!/^https:\/\/books\.google\.com\/books\/content[?][a-zA-Z0-9_=&%-]+$/.test(
			image,
		)
	)
		return undefined;
	const params = new URL(image).searchParams;
	if (
		params.get("id") !== id ||
		[...params.keys()].some(
			(k) =>
				![
					"id",
					"printsec",
					"img",
					"zoom",
					"source",
					"edge",
					"sig",
					"w",
					"h",
				].includes(k),
		)
	)
		return undefined;
	return image;
}
export type Candidate = {
	communityRating?: number;
	ratingsCount?: number;
	image?: string;
	id: string;
	source: "Hardcover" | "Google Books";
	url: string;
	title: string;
	author: string;
	isbn: string;
	totalPages: string;
	publisher: string;
	published: string;
	format: string;
	language: string;
	genre: string;
	series: string;
};
type Row = Record<string, unknown>;
const row = (v: unknown): Row => (v && typeof v === "object" ? (v as Row) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown) =>
	typeof v === "string" ? v.trim().slice(0, 500) : "";
const pages = (v: unknown) =>
	typeof v === "number" && Number.isSafeInteger(v) && v > 0 ? String(v) : "";
/** Provider codes become readable names; unknown vendor strings stay as supplied. */
export function languageName(v: unknown) {
	const raw = text(v);
	if (!raw) return "";
	if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(raw)) return raw;
	try {
		return (
			new Intl.DisplayNames(["en"], {
				type: "language",
				fallback: "code",
			}).of(raw.replaceAll("_", "-")) ?? raw
		);
	} catch {
		return raw;
	}
}
export function isbn(v: unknown): string {
	const s = text(v).replace(/[\s-]/g, "").toUpperCase();
	if (
		/^\d{9}[\dX]$/.test(s) &&
		[...s].reduce((n, c, i) => n + (c === "X" ? 10 : Number(c)) * (10 - i), 0) %
			11 ===
			0
	)
		return s;
	if (
		/^97[89]\d{10}$/.test(s) &&
		[...s].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0
	)
		return s;
	return "";
}
function community(rating: unknown, count: unknown) {
	return {
		...(typeof rating === "number" && rating > 0 && rating <= 5
			? { communityRating: rating }
			: {}),
		...(typeof count === "number" && Number.isSafeInteger(count) && count > 0
			? { ratingsCount: count }
			: {}),
	};
}
export function googleCandidates(value: unknown): Candidate[] {
	return list(row(value).items)
		.slice(0, 10)
		.flatMap((item) => {
			const r = row(item),
				v = row(r.volumeInfo),
				id = text(r.id),
				title = text(v.title);
			if (!id || !title) return [];
			return [
				{
					id,
					source: "Google Books" as const,
					...community(v.averageRating, v.ratingsCount),
					image: providerImage(
						"Google Books",
						row(v.imageLinks).thumbnail ?? row(v.imageLinks).smallThumbnail,
						id,
					),
					url: `https://books.google.com/books?id=${encodeURIComponent(id)}`,
					title,
					author: list(v.authors).map(text).filter(Boolean).join(", "),
					isbn:
						list(v.industryIdentifiers)
							.map((x) => isbn(row(x).identifier))
							.find(Boolean) ?? "",
					totalPages: pages(v.pageCount),
					publisher: text(v.publisher),
					published: text(v.publishedDate),
					format: "",
					language: languageName(v.language),
					genre: list(v.categories).map(text).filter(Boolean).join(", "),
					series: "",
				},
			];
		});
}
export function hardcoverCandidates(value: unknown): Candidate[] {
	return list(row(row(value).data).editions)
		.slice(0, 10)
		.flatMap((item) => {
			const e = row(item),
				b = row(e.book),
				title = text(e.title) || text(b.title),
				id = String(e.id ?? "");
			if (!title || !/^\d+$/.test(id)) return [];
			return [
				{
					id,
					source: "Hardcover" as const,
					...community(b.rating, b.ratings_count),
					image: providerImage("Hardcover", row(e.image).url, id),
					url: `https://hardcover.app/books/${encodeURIComponent(String(e.book_id))}/editions`,
					title,
					author: list(b.contributions)
						.map((c) => text(row(row(c).author).name))
						.filter(Boolean)
						.join(", "),
					isbn: isbn(e.isbn_13) || isbn(e.isbn_10),
					totalPages: pages(e.pages),
					publisher: text(row(e.publisher).name),
					published: text(e.release_date),
					format: text(e.physical_format),
					language: text(row(e.language).language),
					genre: list(row(b.cached_tags).Genre)
						.map((x) => text(row(x).tag))
						.filter(Boolean)
						.join(", "),
					series: text(row(row(b.cached_featured_series).series).name),
				},
			];
		});
}
export async function lookup(
	query: string,
	keys: { hardcover?: string; google?: string },
	fetcher: typeof fetch = fetch,
	consumeBudget?: (provider: "hardcover" | "google") => Promise<boolean>,
) {
	const warnings: string[] = [];
	async function json(url: string, init?: RequestInit) {
		const provider =
			new URL(url).hostname === "api.hardcover.app" ? "hardcover" : "google";
		if (consumeBudget && !(await consumeBudget(provider)))
			throw new Error("Provider quota reached");
		const response = await fetcher(url, {
			...init,
			signal: AbortSignal.timeout(8000),
		});
		if (!response.ok) throw new Error("Provider unavailable");
		const data = await response.json();
		if (row(data).errors) throw new Error("Provider unavailable");
		return data;
	}
	if (keys.hardcover) {
		try {
			const gql = async (query: string, variables: Row) =>
				json("https://api.hardcover.app/v1/graphql", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						authorization: `Bearer ${keys.hardcover!.replace(/^Bearer\s+/i, "")}`,
						"User-Agent": "Folio metadata lookup",
					},
					body: JSON.stringify({ query, variables }),
				});
			const code = isbn(query);
			let where: Row;
			if (code)
				where = { [code.length === 13 ? "isbn_13" : "isbn_10"]: { _eq: code } };
			else {
				const data = await gql(
					'query Search($q: String!) { search(query: $q, query_type: "Book", per_page: 5, page: 1) { ids } }',
					{ q: query },
				);
				const ids = list(row(row(row(data).data).search).ids)
					.map(Number)
					.filter(Number.isSafeInteger)
					.slice(0, 5);
				where = { book_id: { _in: ids } };
			}
			const data = await gql(
				"query Editions($where: editions_bool_exp!) { editions(where: $where, limit: 10, order_by: {users_count: desc}) { id book_id image { url } title isbn_10 isbn_13 pages release_date physical_format publisher { name } language { language } book { title rating ratings_count cached_tags cached_featured_series contributions { author { name } } } } }",
				{ where },
			);
			const results = hardcoverCandidates(data);
			if (results.length) return { results, warnings };
		} catch {
			warnings.push(
				"Hardcover is unavailable. Showing Google Books fallback when available.",
			);
		}
	} else warnings.push("Hardcover is not configured. Trying Google Books.");
	if (keys.google) {
		try {
			const url = new URL("https://www.googleapis.com/books/v1/volumes");
			url.search = new URLSearchParams({
				q: isbn(query) ? `isbn:${isbn(query)}` : query,
				maxResults: "10",
				printType: "books",
				key: keys.google,
			}).toString();
			return {
				results: googleCandidates(await json(url.toString())),
				warnings,
			};
		} catch {
			warnings.push(
				"Google Books is unavailable. Try again or enter the book manually.",
			);
		}
	} else
		warnings.push(
			"Google Books is not configured. You can enter the book manually.",
		);
	return { results: [], warnings };
}
