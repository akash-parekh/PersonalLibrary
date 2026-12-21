import {
	LayoutGrid,
	List,
	PanelRight,
	SlidersHorizontal,
	X,
} from "lucide-react";
import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ownershipOptions, readingOptions } from "./book-model";
import { LibraryInsights } from "./components/library-insights";
import {
	BookGallery,
	EmptyState,
	PageHeader,
	SessionNotice,
} from "./components/library-ui";
import styles from "./components/library-ui.module.css";
import { genreOptions, genreTags } from "./genres";
import { useLibrary } from "./library-context";

const sortLabels: Record<string, string> = {
	title: "Title A–Z",
	author: "Author A–Z",
	recent: "Recently added",
};

const shelfOrder = [
	"Reading",
	"Want to Read",
	"Read",
	"On Hold",
	"Did Not Finish",
	"Untracked",
] as const satisfies readonly (typeof readingOptions)[number][];

const insightsKey = "folio-library-insights";

export default function LibraryPage() {
	const { books, collection } = useLibrary();
	const [params, setParams] = useSearchParams();
	const query = params.get("q") ?? "";
	const ownershipParam = params.get("ownership") ?? "";
	const ownership = (ownershipOptions as readonly string[]).includes(
		ownershipParam,
	)
		? ownershipParam
		: "";
	const readingParam = params.get("reading") ?? "";
	const reading = (readingOptions as readonly string[]).includes(readingParam)
		? readingParam
		: "";
	const genre = params.get("genre") ?? "";
	const sortParam = params.get("sort") ?? "title";
	const sort = Object.hasOwn(sortLabels, sortParam) ? sortParam : "title";
	const list = params.get("view") === "list";
	function update(patch: Record<string, string | null>) {
		setParams(
			(previous) => {
				const next = new URLSearchParams(previous);
				for (const [key, value] of Object.entries(patch)) {
					if (value) next.set(key, value);
					else next.delete(key);
				}
				return next;
			},
			{ replace: true },
		);
	}
	const setQuery = (value: string) => update({ q: value || null });
	const setOwnership = (value: string) => update({ ownership: value || null });
	const setReading = (value: string) => update({ reading: value || null });
	const setGenre = (value: string) => update({ genre: value || null });
	const setSort = (value: string) =>
		update({ sort: value === "title" ? null : value });
	const setList = (value: boolean) => update({ view: value ? "list" : null });
	const [open, setOpen] = useState(false);
	const [insights, setInsights] = useState(() => {
		try {
			return localStorage.getItem(insightsKey) === "open";
		} catch {
			return false;
		}
	});
	function toggleInsights() {
		setInsights(!insights);
		try {
			localStorage.setItem(insightsKey, insights ? "closed" : "open");
		} catch {
			// The toggle still works when device storage is unavailable.
		}
	}
	const toggle = useRef<HTMLButtonElement>(null);
	const panelFilterCount = [ownership, genre].filter(Boolean).length;
	const activeTokens = [
		reading && {
			key: "reading",
			label: `Reading: ${reading}`,
			clear: () => setReading(""),
		},
		ownership && {
			key: "ownership",
			label: `Ownership: ${ownership}`,
			clear: () => setOwnership(""),
		},
		genre && {
			key: "genre",
			label: `Genre: ${genre}`,
			clear: () => setGenre(""),
		},
		query.trim() && {
			key: "query",
			label: `Search: “${query.trim()}”`,
			clear: () => setQuery(""),
		},
	].filter(Boolean) as {
		key: string;
		label: string;
		clear: () => void;
	}[];
	const genres = genreOptions(books);
	const [genreSearch, setGenreSearch] = useState("");
	const matching = genres.filter(({ label }) =>
		label.toLowerCase().includes(genreSearch.trim().toLowerCase()),
	);
	const filtered = books.filter(
		(book) =>
			`${book.title} ${book.author} ${book.series} ${book.isbn}`
				.toLowerCase()
				.includes(query.trim().toLowerCase()) &&
			(!ownership || book.ownership === ownership) &&
			(!genre || genreTags(book.genre).has(genre.toLowerCase())),
	);
	const shelfCounts = new Map<string, number>();
	for (const book of filtered)
		shelfCounts.set(book.reading, (shelfCounts.get(book.reading) ?? 0) + 1);
	const shown = filtered
		.filter((book) => !reading || book.reading === reading)
		.sort((a, b) =>
			sort === "recent"
				? b.createdAt.localeCompare(a.createdAt)
				: sort === "author"
					? a.author.localeCompare(b.author)
					: a.title.localeCompare(b.title),
		);
	function clearFilters() {
		update({ q: null, ownership: null, reading: null, genre: null });
		setGenreSearch("");
	}
	return (
		<div className={styles.page + " " + styles.shelfPage}>
			<PageHeader scenic title="Library" add={books.length > 0} />
			<SessionNotice />
			{books.length === 0 ? (
				collection?.archived.length ? (
					<EmptyState
						title="All your books are archived"
						actions={
							<Link className={styles.actionLink} to="/settings">
								Open archived books
							</Link>
						}
					>
						Restore a book from Settings → Archived books to see it on your
						shelves again. Its notes, rating and reading history are still kept.
					</EmptyState>
				) : (
					<EmptyState title="Your library is empty">
						Search the catalogue or enter a book yourself.
					</EmptyState>
				)
			) : (
				<>
					<div className={styles.toolbarRow}>
						<label className={styles.field}>
							Search library
							<input
								className={styles.control}
								type="search"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								placeholder="Title, author, series or ISBN"
							/>
						</label>
						<label className={styles.field + " " + styles.sortField}>
							Sort by
							<select
								className={styles.control}
								value={sort}
								onChange={(event) => setSort(event.target.value)}
							>
								<option value="title">Title A–Z</option>
								<option value="author">Author A–Z</option>
								<option value="recent">Recently added</option>
							</select>
						</label>
						<div className={styles.toolbarButtons}>
							<IconButton
								variant="secondary"
								icon={
									list ? (
										<LayoutGrid aria-hidden="true" />
									) : (
										<List aria-hidden="true" />
									)
								}
								aria-label={list ? "Grid view" : "List view"}
								title={list ? "Grid view" : "List view"}
								aria-pressed={list}
								onClick={() => setList(!list)}
							/>
							<Button
								className={styles.filterToggle}
								ref={toggle}
								variant="secondary"
								aria-label={
									panelFilterCount > 0
										? `Filters, ${panelFilterCount} active`
										: "Filters"
								}
								aria-expanded={open}
								aria-controls="shelf-filters"
								startIcon={<SlidersHorizontal aria-hidden="true" />}
								onClick={() => {
									setOpen(!open);
									toggle.current?.focus();
								}}
							>
								<span className={styles.filterLabel}>Filters</span>
								{panelFilterCount > 0 && (
									<span className={styles.filterBadge} aria-hidden="true">
										{panelFilterCount}
									</span>
								)}
							</Button>
						</div>
					</div>
					<div
						className={styles.chips}
						role="group"
						aria-label="Filter by reading status"
					>
						<Button
							size="sm"
							variant={reading === "" ? "primary" : "secondary"}
							aria-pressed={reading === ""}
							onClick={() => setReading("")}
						>
							All books ({filtered.length})
						</Button>
						{shelfOrder.map((option) => (
							<Button
								key={option}
								size="sm"
								variant={reading === option ? "primary" : "secondary"}
								aria-pressed={reading === option}
								onClick={() => setReading(option)}
							>
								{option} ({shelfCounts.get(option) ?? 0})
							</Button>
						))}
					</div>
					<div
						id="shelf-filters"
						className={styles.filters}
						data-open={open}
						onKeyDown={(event) => {
							if (event.key === "Escape" && toggle.current?.offsetWidth) {
								setOpen(false);
								toggle.current.focus();
							}
						}}
					>
						<label className={styles.field}>
							Ownership
							<select
								className={styles.control}
								value={ownership}
								onChange={(event) => setOwnership(event.target.value)}
							>
								<option value="">All ownership</option>
								{ownershipOptions.map((option) => (
									<option key={option}>{option}</option>
								))}
							</select>
						</label>
						{genres.length > 0 && (
							<div className={styles.field}>
								<span>Genre</span>
								<div className={styles.actions}>
									{genres.slice(0, 4).map(({ label, count }) => (
										<Button
											key={label}
											size="sm"
											variant={genre === label ? "primary" : "secondary"}
											aria-pressed={genre === label}
											onClick={() => setGenre(genre === label ? "" : label)}
										>
											{label} ({count})
										</Button>
									))}
								</div>
								{genres.length > 4 && (
									<details className={styles.genrePicker}>
										<summary>All genres ({genres.length})</summary>
										<input
											aria-label="Find a genre"
											type="search"
											placeholder="Find a genre"
											className={styles.control}
											value={genreSearch}
											onChange={(event) => setGenreSearch(event.target.value)}
										/>
										<div>
											{matching.map(({ label, count }) => (
												<Button
													key={label}
													variant={genre === label ? "secondary" : "ghost"}
													aria-pressed={genre === label}
													onClick={() => setGenre(genre === label ? "" : label)}
												>
													{label} ({count})
												</Button>
											))}
											{!matching.length && <p>No matching genres.</p>}
										</div>
									</details>
								)}
							</div>
						)}
					</div>
					<div className={styles.resultLine}>
						<p role="status">
							{shown.length} of {books.length}{" "}
							{books.length === 1 ? "book" : "books"} · {sortLabels[sort]}
						</p>
						<div className={styles.actions}>
							<Button
								variant="ghost"
								size="sm"
								startIcon={<PanelRight aria-hidden="true" />}
								aria-controls="library-insights"
								aria-expanded={insights}
								onClick={toggleInsights}
							>
								Insights
							</Button>
							{activeTokens.length > 0 && (
								<Button variant="ghost" size="sm" onClick={clearFilters}>
									Clear all
								</Button>
							)}
						</div>
					</div>
					{activeTokens.length > 0 && (
						<div className={styles.filterTokens} aria-label="Active filters">
							{activeTokens.map((token) => (
								<Button
									key={token.key}
									size="sm"
									variant="secondary"
									endIcon={<X aria-hidden="true" />}
									aria-label={`Remove filter ${token.label}`}
									onClick={token.clear}
								>
									{token.label}
								</Button>
							))}
						</div>
					)}
					<div className={styles.shelfLayout}>
						<div
							id="library-insights"
							hidden={!insights}
							className={styles.insights}
						>
							{insights && <LibraryInsights />}
						</div>
						<div className={styles.shelfResults}>
							{shown.length > 0 ? (
								<BookGallery books={shown} list={list} dense />
							) : (
								<EmptyState
									title="No books match your search"
									actions={
										<Button onClick={clearFilters}>Clear filters</Button>
									}
								>
									Try a different search or clear the active filters. Your saved
									books are all still here.
								</EmptyState>
							)}
						</div>
					</div>
				</>
			)}
		</div>
	);
}
