import { useLayoutEffect, useState } from "react";
import { type BookInput, emptyBook } from "@/features/library/book-model";
import styles from "@/features/library/components/library-ui.module.css";
import preview from "../../../.storybook/preview";
import type { Candidate } from "../../../supabase/functions/metadata-lookup/providers";
import { CatalogueSearch } from "./catalogue-search";

const fixture: Candidate = {
	id: "1",
	source: "Hardcover",
	url: "https://hardcover.app/books/2/editions",
	title:
		"A very long fictional edition title for reviewing books on a narrow shelf without clipping metadata",
	author: "Fictional Writer",
	isbn: "9780306406157",
	totalPages: "200",
	genre: "Fiction, Adventure",
	series: "Fictional shelf series",
	publisher: "Fictional Press",
	published: "2026-01-01",
	format: "Paperback",
	language: "English",
};
function Example({
	scenario,
}: {
	scenario: "result" | "empty" | "error" | "google";
}) {
	const [scale, setScale] = useState("100");
	useLayoutEffect(() => {
		const original = document.documentElement.style.fontSize;
		document.documentElement.style.fontSize = `${scale}%`;
		return () => {
			document.documentElement.style.fontSize = original;
		};
	}, [scale]);
	const [draft, setDraft] = useState<BookInput>({
		...emptyBook,
		title: "Existing title",
		author: "Existing author",
		genre: "Existing genre",
		notes: "Private fixture note",
		ownership: "Owned" as const,
		reading: "Reading" as const,
		progress: "10",
	});
	return (
		<main
			style={{
				padding: "1rem",
				maxWidth: "70rem",
				marginInline: "auto",
				overflowWrap: "anywhere",
			}}
		>
			<h1>Metadata review checks</h1>
			<label>
				Text scale
				<select value={scale} onChange={(e) => setScale(e.target.value)}>
					<option value="100">100%</option>
					<option value="200">200%</option>
				</select>
			</label>
			<CatalogueSearch
				current={draft}
				disabled={false}
				refreshing
				initialQuery="Fictional book"
				lookupPreview={async () => {
					if (scenario === "error")
						throw new Error(
							"Catalogue search is unavailable. Try again or use manual entry.",
						);
					return {
						results:
							scenario === "empty"
								? []
								: [
										scenario === "google"
											? {
													...fixture,
													source: "Google Books",
													id: "fixture",
													url: "https://books.google.com/books?id=fixture",
													series: "",
												}
											: fixture,
									],
						warnings:
							scenario === "google"
								? [
										"Hardcover is unavailable. Showing Google Books fallback when available.",
									]
								: [],
					};
				}}
				onSelect={(value) => {
					setDraft({ ...draft, ...value });
					return true;
				}}
			/>
			<h2>Manual entry remains available</h2>
			<label className={styles.field}>
				Manual title
				<input
					className={styles.control}
					value={draft.title}
					onChange={(e) => setDraft({ ...draft, title: e.target.value })}
				/>
			</label>
			<p>Retained private note: {draft.notes}</p>
			<p>
				Reading state: {draft.reading}, {draft.progress} pages.
			</p>
			<p role="status">Draft source: {draft.metadata?.source ?? "Manual"}</p>
		</main>
	);
}
const meta = preview.meta({
	title: "Verification/Metadata lookup",
	parameters: { layout: "fullscreen" },
});
export const Review = meta.story({
	render: () => <Example scenario="result" />,
});
export const Empty = meta.story({ render: () => <Example scenario="empty" /> });
export const Failure = meta.story({
	render: () => <Example scenario="error" />,
});
export const GoogleFallback = meta.story({
	render: () => <Example scenario="google" />,
});
