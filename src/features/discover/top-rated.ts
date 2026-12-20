import { useEffect, useState } from "react";

const endpoint =
	"https://openlibrary.org/search.json?q=ratings_count%3A%5B150%20TO%20*%5D&sort=rating&fields=key,title,author_name,subject,cover_i,ratings_average,ratings_count&limit=100";
const cacheKey = "folio:open-library:top-rated:v1";

export type Work = {
	subject?: string[];
	key: string;
	cover_i?: number;
	title: string;
	author_name: string[];
	ratings_average: number;
	ratings_count: number;
};
type Feed = { updated: number; works: Work[] };

function parseWorks(value: unknown): Work[] {
	if (!Array.isArray(value)) return [];
	const works: Work[] = [];
	for (const row of value.slice(0, 100)) {
		if (
			typeof row?.key !== "string" ||
			!/^\/works\/OL\d+W$/.test(row.key) ||
			typeof row.title !== "string" ||
			!row.title.trim() ||
			!Array.isArray(row.author_name) ||
			!row.author_name.every((name: unknown) => typeof name === "string") ||
			!Number.isInteger(row.ratings_count) ||
			row.ratings_count < 150 ||
			!Number.isFinite(row.ratings_average) ||
			row.ratings_average < 1 ||
			row.ratings_average > 5
		)
			continue;
		const { key, title, author_name, ratings_average, ratings_count } = row;
		const cover_i =
			Number.isSafeInteger(row.cover_i) && row.cover_i > 0
				? row.cover_i
				: undefined;
		works.push({
			subject: Array.isArray(row.subject)
				? row.subject.filter((v: unknown) => typeof v === "string").slice(0, 80)
				: [],
			key,
			title,
			author_name,
			cover_i,
			ratings_average,
			ratings_count,
		});
	}
	return works;
}

// Store public results before filtering against the user's private collection.
function readFeed(): Feed | null {
	try {
		const data = JSON.parse(localStorage.getItem(cacheKey) ?? "null");
		const works = parseWorks(data?.works);
		if (works.length && Number.isFinite(data.updated))
			return { works, updated: data.updated };
	} catch {
		/* Storage may be unavailable. */
	}
	return null;
}

export function useTopRated(online: boolean) {
	const [feed, setFeed] = useState(readFeed);
	const [status, setStatus] = useState<
		"loading" | "ready" | "failed" | "temporary"
	>("loading");
	const [attempt, retry] = useState(0);
	useEffect(() => {
		if (!online) return;
		const controller = new AbortController();
		let active = true;
		const timer = setTimeout(() => controller.abort(), 10000);
		async function refresh() {
			setStatus("loading");
			try {
				const response = await fetch(endpoint, {
					signal: controller.signal,
					credentials: "omit",
					referrerPolicy: "no-referrer",
					cache: "no-store",
				});
				if (!response.ok) throw new Error("Ratings unavailable");
				const works = parseWorks((await response.json()).docs);
				if (!works.length) throw new Error("Empty feed");
				if (!active) return;
				const next = { works, updated: Date.now() };
				setFeed(next);
				try {
					localStorage.setItem(cacheKey, JSON.stringify(next));
					setStatus("ready");
				} catch {
					setStatus("temporary");
				}
			} catch {
				if (active) setStatus("failed");
			} finally {
				clearTimeout(timer);
			}
		}
		void refresh();
		return () => {
			active = false;
			clearTimeout(timer);
			controller.abort();
		};
	}, [online, attempt]);
	return { feed, status, refresh: () => retry((n) => n + 1) };
}
