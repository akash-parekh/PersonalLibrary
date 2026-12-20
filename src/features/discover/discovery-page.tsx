import { useState } from "react";
import { useNavigate } from "react-router";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import { PageHeader } from "@/features/library/components/library-ui";
import styles from "@/features/library/components/library-ui.module.css";
import { type BookInput, emptyBook } from "../library/book-model";
import { useLibrary } from "../library/library-context";
import { CatalogueSearch } from "../metadata/catalogue-search";
import { useTopRated } from "./top-rated";

export default function DiscoverPage() {
	const { books, drafts, setDraft, saving } = useLibrary();
	const online = useOnlineStatus();
	const navigate = useNavigate();
	const [query, setQuery] = useState({ title: "", index: 0 });
	const [limit, setLimit] = useState(6);
	const [pendingDetails, setPendingDetails] = useState<BookInput | null>(null);
	const { feed, status, refresh } = useTopRated(online);
	const picks = (feed?.works ?? []).filter(
		(item) =>
			!books.some(
				(book) => book.title.trim().toLowerCase() === item.title.toLowerCase(),
			),
	);
	function applyEdition(details: BookInput) {
		setDraft("new", details);
		navigate("/library/new");
		return true;
	}
	return (
		<div className={styles.page}>
			<PageHeader title="Discover" add={false} />
			<div id="catalogue" tabIndex={-1}>
				<CatalogueSearch
					key={query.index}
					initialQuery={query.title}
					showManualLink
					disabled={!online || Boolean(saving)}
					current={drafts.new ?? emptyBook}
					onSelect={(details) => {
						if (drafts.new) {
							setPendingDetails(details);
							return false;
						}
						return applyEdition(details);
					}}
				/>
			</div>
			<section className={styles.section}>
				<h2>Top rated</h2>
				<p className={styles.muted}>
					Open Library · 150+ ratings
					{feed && " · Updated " + new Date(feed.updated).toLocaleString()}
				</p>
				<p role="status">
					{!online
						? feed
							? "Offline · Showing saved ratings."
							: "Connect to load ratings for the first time."
						: status === "loading"
							? "Updating ratings…"
							: status === "failed"
								? feed
									? "Couldn’t refresh. Showing saved ratings."
									: "Couldn’t load ratings. Try again."
								: status === "temporary"
									? "Ratings couldn’t be saved for offline use."
									: null}
				</p>
				{online && (
					<div className={styles.actions}>
						<Button
							variant="secondary"
							disabled={status === "loading"}
							onClick={refresh}
						>
							Refresh ratings
						</Button>
					</div>
				)}
				{status === "loading" && !feed && (
					<div className={styles.skeletonCards} aria-hidden="true">
						{[0, 1, 2].map((index) => (
							<div key={index} className={styles.skeletonCard}>
								<div className={styles.skeletonCover} />
								<div className={styles.skeletonLine} />
								<div
									className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
								/>
							</div>
						))}
					</div>
				)}

				{picks.slice(0, limit).map((item) => (
					<article key={item.key} className={styles.panel}>
						<h3>{item.title}</h3>
						<p>{item.author_name.join(", ")}</p>
						<p className={styles.muted}>
							★ {item.ratings_average.toFixed(2)} / 5 · {item.ratings_count}{" "}
							ratings
						</p>
						<div className={styles.actions}>
							<Button
								variant="secondary"
								disabled={!online}
								onClick={() => {
									setQuery({ title: item.title, index: query.index + 1 });
									requestAnimationFrame(() => {
										const form =
											document.querySelector<HTMLFormElement>(
												"#catalogue form",
											);
										form?.scrollIntoView({ block: "center" });
										form?.requestSubmit();
									});
								}}
							>
								Find editions
							</Button>
							<a
								href={"https://openlibrary.org" + item.key}
								target="_blank"
								rel="noreferrer"
							>
								Open Library
							</a>
						</div>
					</article>
				))}
				{feed && !picks.length && (
					<p className={styles.notice}>
						You already have every featured title. Search the catalogue above to
						find something new.
					</p>
				)}
				{limit < picks.length && (
					<Button variant="secondary" onClick={() => setLimit(limit + 6)}>
						Show more
					</Button>
				)}
			</section>
			{pendingDetails && (
				<ConfirmDialog
					open
					title="Apply this edition to your open draft?"
					description="You have unsaved changes in the Add book draft. Using this edition replaces that draft."
					confirmLabel="Apply edition"
					onCancel={() => setPendingDetails(null)}
					onConfirm={() => {
						const details = pendingDetails;
						setPendingDetails(null);
						if (details) applyEdition(details);
					}}
				/>
			)}
		</div>
	);
}
