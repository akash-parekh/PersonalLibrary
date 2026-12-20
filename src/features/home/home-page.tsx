import { Link } from "react-router";
import {
	BookGallery,
	EmptyState,
	PageHeader,
	SessionNotice,
} from "@/features/library/components/library-ui";
import styles from "@/features/library/components/library-ui.module.css";
import { useLibrary } from "@/features/library/library-context";
import { ReadingGoal } from "../goals/reading-goal";

export default function HomePage() {
	const { books } = useLibrary();
	const reading = books
		.filter((book) => book.reading === "Reading")
		.slice(0, 5);
	const next = books
		.filter((book) => book.reading === "Want to Read")
		.slice(0, 5);
	const featured = new Set([...reading, ...next].map((book) => book.id));
	const recent = books
		.filter((book) => !featured.has(book.id))
		.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
		.slice(0, 5);
	const shelves = [
		{
			title: reading.length ? "Continue reading" : "Up next",
			items: reading.length ? reading : next,
		},
		...(reading.length ? [{ title: "Up next", items: next }] : []),
		{ title: "Recently added", items: recent },
	].filter((shelf) => shelf.items.length);
	function shelf({
		title,
		items,
		primary = false,
	}: (typeof shelves)[number] & { primary?: boolean }) {
		return (
			<section className={styles.section} key={title}>
				<div className={styles.wishHeading}>
					<h2>{title}</h2>
					<Link
						className={styles.addLink}
						to="/library"
						aria-label={`See all books in ${title}`}
					>
						See all
					</Link>
				</div>
				<BookGallery books={items} dense={primary} />
			</section>
		);
	}
	return (
		<div className={styles.page}>
			<PageHeader
				title="Home"
				description="Your reading room"
				add={books.length > 0}
			/>
			<SessionNotice />

			{books.length === 0 ? (
				<EmptyState title="Your next chapter starts here">
					Add your first book to start your library.
				</EmptyState>
			) : (
				shelf({ ...shelves[0], primary: true })
			)}
			<ReadingGoal />
			{shelves.slice(1).map((item) => shelf(item))}
			{books.length > 0 && (
				<div className={styles.stats}>
					<span>
						{books.length} {books.length === 1 ? "book" : "books"}
					</span>
					<span>
						{books.filter((book) => book.ownership === "Owned").length} owned
					</span>
					<span>
						{books.filter((book) => book.reading === "Read").length} read
					</span>
				</div>
			)}
		</div>
	);
}
