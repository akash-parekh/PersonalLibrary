import type { Candidate } from "../../../supabase/functions/metadata-lookup/providers.ts";

const normalize = (text: string) =>
	text
		.normalize("NFKC")
		.trim()
		.toLowerCase()
		.replace(/[’‘]/g, "'")
		.replace(/\s+/g, " ");
export function editionGroups(results: Candidate[]) {
	const groups = new Map<string, Candidate[]>();
	const seen = new Set<string>();
	for (const result of results) {
		const id = JSON.stringify([result.source, result.id]);
		if (seen.has(id)) continue;
		seen.add(id);
		const author = normalize(result.author ?? "");
		const key = author
			? JSON.stringify(["work", normalize(result.title), author])
			: id;
		const group = groups.get(key) ?? [];
		group.push(result);
		groups.set(key, group);
	}
	return Array.from(groups.values());
}
