import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import NotFoundPage from "@/components/not-found-page";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { MetadataSource } from "@/features/metadata/metadata-source";
import { progressPercent, progressSummary } from "./book-model";
import { ArchiveBookAction } from "./components/archive-dialog";
import { CoverPreview } from "./components/cover-preview";
import { SessionNotice } from "./components/library-ui";
import styles from "./components/library-ui.module.css";
import { ProgressDialog } from "./components/progress-dialog";
import { QuickLogButton } from "./components/quick-log-picker";
import { useLibrary } from "./library-context";

function BookTitle({ title }: { title: string }) {
	const heading = useRef<HTMLHeadingElement>(null);
	const [expanded, setExpanded] = useState(false);
	const [long, setLong] = useState(false);
	useLayoutEffect(() => {
		const element = heading.current;
		if (!element || expanded) return;
		const observer = new ResizeObserver(() =>
			setLong(element.scrollHeight > element.clientHeight + 1),
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, [expanded, title]);
	return (
		<div>
			<h1
				ref={heading}
				id="book-title"
				className={expanded ? undefined : styles.shortTitle}
			>
				{title}
			</h1>
			{long && (
				<Button
					variant="ghost"
					aria-controls="book-title"
					aria-expanded={expanded}
					onClick={() => setExpanded(!expanded)}
				>
					{expanded ? "Show less" : "Show full title"}
				</Button>
			)}
		</div>
	);
}

export default function BookDetailsPage() {
	const { bookId } = useParams();
	const online = useOnlineStatus();
	const location = useLocation();
	const { collection, books, persistent } = useLibrary();
	const [progressOpen, setProgressOpen] = useState(false);
	const book = books.find((item) => item.id === bookId);
	if (!book) return <NotFoundPage book />;
	const percent = progressPercent(
		book.progress,
		book.progressUnit,
		book.totalPages,
	);
	const metadataRows: {
		label: string;
		value: string;
		addLabel: string;
	}[] = [
		{ label: "ISBN", value: book.isbn, addLabel: "Add ISBN" },
		{ label: "Genre", value: book.genre, addLabel: "Add genre" },
		{ label: "Series", value: book.series, addLabel: "Add series" },
		{ label: "Total pages", value: book.totalPages, addLabel: "Add pages" },
		{
			label: book.progressUnit === "percent" ? "Percentage read" : "Pages read",
			value: book.progress,
			addLabel: "Add progress",
		},
		{
			label: "Rating",
			value: book.rating ? `${book.rating} / 5` : "",
			addLabel: "Add rating",
		},
		{ label: "Started", value: book.started, addLabel: "Add start date" },
		{ label: "Finished", value: book.finished, addLabel: "Add finish date" },
		...(book.ownership === "Want to Buy"
			? [
					{
						label: "Purchase priority",
						value: book.priority,
						addLabel: "Change priority",
					},
				]
			: []),
	];
	const editPath = `/library/${book.id}/edit`;
	const showProgress =
		book.reading === "Reading" ||
		Boolean(book.progress) ||
		Boolean(book.totalPages);
	return (
		<div className={styles.page + " " + styles.detailsPage}>
			<Link to="/library">← Back to library</Link>
			<div className={styles.details}>
				<CoverPreview book={book} compact />
				<header className={styles.bookHeading}>
					<BookTitle key={book.title} title={book.title} />
					{book.author && <p className={styles.muted}>{book.author}</p>}
					<div className={styles.detailHeaderActions}>
						<Link
							className={styles.actionLink + " " + styles.secondaryLink}
							to={editPath}
						>
							Edit book
						</Link>
						{collection && <ArchiveBookAction book={book} navigateToLibrary />}
					</div>
				</header>
			</div>
			<SessionNotice />
			<p role="status" className={styles.muted}>
				{location.state?.saved
					? persistent
						? "Book saved to your account."
						: "Book saved for this session."
					: ""}
			</p>
			<section className={styles.panel} aria-labelledby="status-heading">
				<h2 id="status-heading">Your status</h2>
				<div className={styles.statusRows}>
					<div className={styles.statusRow}>
						<div className={styles.statusIdentity}>
							<span className={styles.statusLabel}>Ownership</span>
							<span
								className={styles.badge}
								data-kind="ownership"
								data-value={book.ownership}
							>
								{book.ownership}
							</span>
						</div>
						<div className={styles.statusRowActions}>
							<QuickLogButton book={book} showLabel label="Change ownership" />
						</div>
					</div>
					<div className={styles.statusRow}>
						<div className={styles.statusIdentity}>
							<span className={styles.statusLabel}>Reading</span>
							<span
								className={styles.badge}
								data-kind="reading"
								data-value={book.reading}
							>
								{book.reading}
							</span>
						</div>
						{showProgress && (
							<div className={styles.progressSummary}>
								<span>{progressSummary(book)}</span>
								{percent !== null && (
									<progress
										className={styles.progressBar}
										aria-label="Reading progress"
										value={percent}
										max={100}
									/>
								)}
							</div>
						)}
						<div className={styles.statusRowActions}>
							<Button
								size="sm"
								variant={book.reading === "Reading" ? "primary" : "secondary"}
								disabled={!online}
								onClick={() => setProgressOpen(true)}
							>
								Update progress
							</Button>
							<QuickLogButton book={book} showLabel label="Change reading" />
						</div>
					</div>
				</div>
			</section>
			<section className={styles.panel} aria-labelledby="details-heading">
				<h2 id="details-heading">Book details</h2>
				<dl className={styles.metadata}>
					{metadataRows.map(({ label, value, addLabel }) => (
						<div key={label}>
							<dt>{label}</dt>
							<dd>
								{value || (
									<Link className={styles.addLink} to={editPath}>
										{addLabel}
									</Link>
								)}
							</dd>
						</div>
					))}
					<div className={styles.full}>
						<dt>Private notes</dt>
						<dd className={styles.linkedNote}>
							{book.notes && <p className={styles.notes}>{book.notes}</p>}
							<Link className={styles.addLink} to={editPath}>
								{book.notes ? "Edit note" : "Add note"}
							</Link>
						</dd>
					</div>
				</dl>
				{book.metadata && (
					<section aria-label="Metadata attribution">
						<h3>Metadata source</h3>
						<MetadataSource metadata={book.metadata} />
						{(book.metadata.publisher ||
							book.metadata.published ||
							book.metadata.format ||
							book.metadata.language) && (
							<p className={styles.muted}>
								{[
									book.metadata.format,
									book.metadata.language,
									[
										book.metadata.publisher,
										book.metadata.published?.slice(0, 4),
									]
										.filter(Boolean)
										.join(", "),
								]
									.filter(Boolean)
									.join(" · ")}
							</p>
						)}
						<p>
							Edition ID: {book.metadata.id}. Retrieved:{" "}
							{new Date(book.metadata.retrievedAt).toLocaleDateString()}. Fields
							may include your edits.
						</p>
					</section>
				)}
			</section>
			<div className={styles.stickyActions}>
				<Link className={styles.actionLink} to={editPath}>
					Edit book
				</Link>
				{collection && (
					<ArchiveBookAction book={book} navigateToLibrary placement="top" />
				)}
			</div>
			<ProgressDialog
				open={progressOpen}
				onClose={() => setProgressOpen(false)}
				book={book}
			/>
		</div>
	);
}
