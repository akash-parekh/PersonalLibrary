import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import { IconButton } from "@/components/ui/icon-button";
import {
	BookFace,
	BookGrid,
	BookGridSkeleton,
	PageHeader,
} from "@/features/library/components/library-ui";
import styles from "@/features/library/components/library-ui.module.css";
import { type BookInput, emptyBook } from "../library/book-model";
import { useLibrary } from "../library/library-context";
import { CatalogueSearch } from "../metadata/catalogue-search";
import { discoveryShelves } from "./shelves";
import { useTopRated, type Work } from "./top-rated";

export default function DiscoverPage() {
	const { books, drafts, setDraft, saving } = useLibrary();
	const online = useOnlineStatus();
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const savedQuery = params.get("q") ?? "";
	const [query, setQuery] = useState(() => ({ title: savedQuery, index: 0 }));
	const [searching, setSearching] = useState(
		() => savedQuery.trim().length >= 2,
	);
	const [limit, setLimit] = useState(6);
	const [pendingDetails, setPendingDetails] = useState<BookInput | null>(null);
	const { feed, status, refresh } = useTopRated(online);
	const { matches, picks } = discoveryShelves(books, feed?.works ?? []);
	function rememberQuery(value: string) {
		if ((params.get("q") ?? "") === value) return;
		setParams(
			(previous) => {
				const next = new URLSearchParams(previous);
				if (value) next.set("q", value);
				else next.delete("q");
				return next;
			},
			{ replace: true },
		);
	}
	function findEditions(title: string) {
		setQuery((previous) => ({ title, index: previous.index + 1 }));
		rememberQuery(title);
		requestAnimationFrame(() =>
			document
				.querySelector<HTMLFormElement>("#catalogue form")
				?.scrollIntoView({ block: "center" }),
		);
	}
	function renderWork(item: Work, reason?: string) {
		return (
			<article key={item.key} className={styles.cardShell}>
				<a
					className={styles.card}
					href={"https://openlibrary.org" + item.key}
					aria-description="Opens Open Library in a new tab"
					target="_blank"
					rel="noreferrer"
				>
					<BookFace
						book={{
							title: item.title,
							author: item.author_name.join(", "),
						}}
						src={
							item.cover_i
								? `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg?default=false`
								: undefined
						}
					/>
				</a>
				{reason && <p className={styles.rating}>{reason}</p>}
				<p className={styles.rating}>
					★ {item.ratings_average.toFixed(2)} / 5 · {item.ratings_count} ratings
				</p>
				<div className={styles.shelfActions}>
					<Button
						variant="secondary"
						disabled={!online}
						onClick={() => findEditions(item.title)}
					>
						Find editions
					</Button>
				</div>
			</article>
		);
	}
	function applyEdition(details: BookInput) {
		setDraft("new", details);
		navigate("/library/new");
		return true;
	}
	function exitSearch() {
		setQuery((previous) => ({ title: "", index: previous.index + 1 }));
		rememberQuery("");
		setSearching(false);
		requestAnimationFrame(() => window.scrollTo({ top: 0 }));
	}
	return (
		<div className={styles.page}>
			<PageHeader scenic title="Discover" add={false} />
			{!searching && (
				<>
					<div className={styles.actions}>
						<Button
							variant="secondary"
							onClick={() =>
								document
									.querySelector<HTMLInputElement>("#catalogue input")
									?.focus()
							}
						>
							Search books ↓
						</Button>
					</div>
					<section className={styles.section} aria-label="Recommendations">
						<h2>Recommended for you</h2>
						{matches.length ? (
							<BookGrid>
								{matches.map(({ item, reason }) => renderWork(item, reason))}
							</BookGrid>
						) : online && !feed && status === "loading" ? (
							<p>Finding suggestions…</p>
						) : (
							<p className={styles.notice}>
								{!books.length
									? "Add books to your library to get suggestions."
									: !feed
										? "Suggestions need a saved ratings list."
										: "No new matches for your authors or genres in this selection."}
							</p>
						)}
					</section>
					<section className={styles.section}>
						<div className={styles.wishHeading}>
							<div>
								<h2>Top rated</h2>
								<p
									className={styles.rating}
									title={
										feed
											? "Updated " + new Date(feed.updated).toLocaleString()
											: undefined
									}
								>
									Open Library · 150+ ratings
								</p>
							</div>
							{online && (
								<IconButton
									icon={<RefreshCw aria-hidden="true" />}
									aria-label="Refresh ratings"
									title="Refresh ratings"
									disabled={status === "loading"}
									onClick={refresh}
								/>
							)}
						</div>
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
						{status === "loading" && !feed && <BookGridSkeleton />}
						{picks.length > 0 && (
							<BookGrid>
								{picks.slice(0, limit).map((item) => renderWork(item))}
							</BookGrid>
						)}
						{feed && !picks.length && (
							<p className={styles.notice}>
								You already have every featured title. Search the catalogue
								below to find something new.
							</p>
						)}
						{(limit < picks.length || limit > 6) && (
							<div className={styles.actions}>
								{limit < picks.length && (
									<Button
										variant="secondary"
										onClick={() => setLimit(limit + 6)}
									>
										Show more
									</Button>
								)}
								{limit > 6 && (
									<Button variant="ghost" onClick={() => setLimit(6)}>
										Show less
									</Button>
								)}
							</div>
						)}
					</section>
				</>
			)}
			<section className={styles.section} id="catalogue" tabIndex={-1}>
				<div className={styles.wishHeading}>
					<h2>Search books</h2>
					{searching && (
						<Button variant="ghost" onClick={exitSearch}>
							Back to recommendations
						</Button>
					)}
				</div>
				<CatalogueSearch
					key={query.index}
					initialQuery={query.title}
					autoSearch
					showManualLink
					disabled={!online || Boolean(saving)}
					current={drafts.new ?? emptyBook}
					onSearchActiveChange={setSearching}
					onQueryChange={rememberQuery}
					onSelect={(details) => {
						if (drafts.new) {
							setPendingDetails(details);
							return false;
						}
						return applyEdition(details);
					}}
				/>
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
