import type { Candidate } from "../../../supabase/functions/metadata-lookup/providers.ts";
import type { BookInput, MetadataAttribution } from "../library/book-model.ts";
export const metadataFields = [
	"title",
	"author",
	"isbn",
	"totalPages",
	"genre",
	"series",
] as const;
export type MetadataField = (typeof metadataFields)[number];
export function reviewedMetadata(
	current: BookInput,
	candidate: Candidate,
	fields: readonly MetadataField[],
	retrievedAt: string,
	useCover = false,
): BookInput {
	const next = { ...current };
	for (const field of fields) next[field] = candidate[field];
	const metadata: MetadataAttribution = {
		...(candidate.communityRating
			? { communityRating: candidate.communityRating }
			: {}),
		...(candidate.ratingsCount ? { ratingsCount: candidate.ratingsCount } : {}),
		...(candidate.published ? { published: candidate.published } : {}),
		...(candidate.publisher ? { publisher: candidate.publisher } : {}),
		...(candidate.format ? { format: candidate.format } : {}),
		...(candidate.language ? { language: candidate.language } : {}),
		source: candidate.source,
		id: candidate.id,
		url: candidate.url,
		retrievedAt,
		title: candidate.title,
		author: candidate.author,
		isbn: candidate.isbn,
		totalPages: candidate.totalPages,
		genre: candidate.genre,
		series: candidate.series,
	};
	next.metadata = metadata;
	if (useCover && candidate.image)
		next.cover = {
			source: candidate.source,
			id: candidate.id,
			url: candidate.url,
			image: candidate.image,
		};
	return next;
}
