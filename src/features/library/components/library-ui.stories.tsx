import { useState } from "react";
import { MemoryRouter } from "react-router";
import { Button } from "@/components/ui/button";
import preview from "../../../../.storybook/preview";
import { type Book, emptyBook, readingOptions } from "../book-model";
import { BookCover, BookGallery, EmptyState, PageHeader } from "./library-ui";

const sample: Book = {
	...emptyBook,
	id: "fictional-example",
	title:
		"A very long fictional title for checking narrow library layouts and cover placeholders",
	author: "Example Author",
	ownership: "Want to Buy",
	reading: "Read",
	createdAt: "2026-12-16",
};
const meta = preview.meta({
	title: "Library/Shared components",
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
});
export const EmptyLibrary = meta.story({
	render: () => (
		<EmptyState title="A shelf of possibilities">
			Add your first book to begin.
		</EmptyState>
	),
});
export const MissingCover = meta.story({
	render: () => (
		<div style={{ width: 152 }}>
			<BookCover book={sample} />
		</div>
	),
});
export const Gallery = meta.story({
	render: () => (
		<BookGallery
			books={[
				sample,
				{
					...sample,
					id: "second",
					title: "Another fictional book",
					author: "",
				},
			]}
		/>
	),
});
export const CompactList = meta.story({
	render: () => <BookGallery books={[sample]} list />,
});
export const StatusIndicators = meta.story({
	render: () => (
		<BookGallery
			books={readingOptions.map((reading, index) => ({
				...sample,
				id: `status-${index}`,
				title: `Fictional ${reading} example`,
				reading,
				ownership: index % 2 ? "Owned" : "Want to Buy",
			}))}
		/>
	),
});
export const LongPageHeader = meta.story({
	render: () => (
		<PageHeader
			title={sample.title}
			description="An example description that wraps at narrow widths and enlarged text sizes."
		/>
	),
});

const availableCover = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#e5efe9"/><text x="100" y="150" text-anchor="middle" fill="#17211c" font-size="18">Example cover</text></svg>')}`;
export const AvailableCover = meta.story({
	render: () => (
		<div style={{ width: 152 }}>
			<BookCover book={sample} src={availableCover} />
		</div>
	),
});
export const FailedCover = meta.story({
	render: () => (
		<div style={{ width: 152 }}>
			<BookCover book={sample} src="/__intentional_missing_cover__.png" />
		</div>
	),
});

function CoverRecoveryExample() {
	const [available, setAvailable] = useState(false);
	return (
		<div style={{ display: "grid", gap: 16, maxWidth: 240 }}>
			<BookCover
				book={sample}
				src={available ? availableCover : "/__intentional_missing_cover__.png"}
			/>
			<Button onClick={() => setAvailable(!available)}>
				{available ? "Use missing cover" : "Use available cover"}
			</Button>
		</div>
	);
}
export const CoverSourceRecovery = meta.story({
	render: () => <CoverRecoveryExample />,
});

export const StatusMatrix = meta.story({
	render: () => (
		<BookGallery
			books={[
				{
					...sample,
					id: "owned-reading",
					title: "Owned and currently reading",
					ownership: "Owned",
					reading: "Reading",
				},
				{
					...sample,
					id: "not-owned-read",
					title: "Not owned but already read",
					ownership: "Not Owned",
					reading: "Read",
				},
				{
					...sample,
					id: "wish-on-hold",
					title: "Wishlist item paused for now",
					ownership: "Want to Buy",
					reading: "On Hold",
				},
				{
					...sample,
					id: "owned-untracked",
					title: "Owned but not tracked yet",
					ownership: "Owned",
					reading: "Untracked",
				},
			]}
		/>
	),
});

export const ContentStressFixtures = meta.story({
	render: () => (
		<BookGallery
			books={[
				{
					...sample,
					id: "non-latin",
					title: "百年孤独",
					author: "加夫列尔·加西亚·马尔克斯",
					series:
						"A very long fictional series name that keeps going and going",
					notes: "A long private note ".repeat(60),
					ownership: "Owned",
					reading: "Reading",
				},
				{
					...sample,
					id: "no-author",
					title: "A title with no author at all",
					author: "",
				},
				{
					...sample,
					id: "long-multi-author",
					title:
						"A remarkably long fictional title that wraps across several lines inside a narrow card and a long list row",
					author:
						"First Example Author, Second Example Author, Third Example Author and Fourth Example Author",
				},
			]}
		/>
	),
});
