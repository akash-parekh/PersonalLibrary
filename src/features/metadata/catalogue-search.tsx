import { FunctionsHttpError } from "@supabase/supabase-js";
import { ScanBarcode, Search } from "lucide-react";
import {
	type FormEvent,
	useContext,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { Link } from "react-router";
import { supabase } from "@/backend/supabase";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog/Dialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { RadioGroup } from "@/components/ui/radio-group/RadioGroup";
import { useSnackbar } from "@/components/ui/snackbar/snackbar-context";
import { useAuth } from "@/features/auth/auth-context";
import type { BookInput } from "@/features/library/book-model";
import {
	emptyBook,
	normalizeIsbn,
	validateBook,
	validIsbn,
} from "@/features/library/book-model";
import dialogs from "@/features/library/components/book-dialogs.module.css";
import {
	BookFace,
	BookGrid,
	BookGridSkeleton,
} from "@/features/library/components/library-ui";
import styles from "@/features/library/components/library-ui.module.css";
import { QuickLogButton } from "@/features/library/components/quick-log-picker";
import { LibraryContext } from "@/features/library/library-context";
import {
	ownershipChoices,
	readingChoices,
} from "@/features/library/status-options";
import { seriesKey } from "@/features/wishlist/series-model";
import type { Candidate } from "../../../supabase/functions/metadata-lookup/providers";
import { androidScanner, scanBook } from "./android-scan";
import { libraryMatch } from "./catalogue-match";
import css from "./catalogue-search.module.css";
import { editionGroups } from "./edition-groups";
import { isbnMatch, scanFailure } from "./isbn-scan";
import {
	type MetadataField,
	metadataFields,
	reviewedMetadata,
} from "./metadata-review";
import { MetadataSource } from "./metadata-source";
export type LookupResult = {
	results: Candidate[];
	warnings: string[];
	hasMore?: boolean;
};
async function searchCatalogue(query: string, page = 0): Promise<LookupResult> {
	if (!supabase)
		throw new Error(
			"Connect an account to search. Manual entry remains available.",
		);
	const { data, error } = await supabase.functions.invoke("metadata-lookup", {
		body: { query, ...(page > 0 ? { page } : {}) },
	});
	if (error) {
		let message =
			"Catalogue search is unavailable. Try again or use manual entry.";
		if (error instanceof FunctionsHttpError) {
			const body = await error.context.json().catch(() => null);
			if (typeof body?.error === "string") message = body.error;
		}
		throw new Error(message);
	}
	if (!Array.isArray(data?.results) || !Array.isArray(data?.warnings))
		throw new Error("Search could not finish. Try again or use manual entry.");
	return data;
}
const labels: Record<MetadataField, string> = {
	title: "Title",
	author: "Author",
	isbn: "ISBN",
	totalPages: "Total pages",
	genre: "Genre",
	series: "Series",
};
type AddStatus = Pick<BookInput, "ownership" | "reading">;
const libraryStatus: AddStatus = { ownership: "Owned", reading: "Untracked" };
const wishlistStatus: AddStatus = {
	ownership: "Want to Buy",
	reading: "Untracked",
};
function AddStatusDialog({
	result,
	disabled,
	onClose,
	onAdd,
}: {
	result: Candidate;
	disabled: boolean;
	onClose: () => void;
	onAdd: (status: AddStatus) => Promise<string | null>;
}) {
	const formId = useId();
	const [ownership, setOwnership] = useState<AddStatus["ownership"]>("Owned");
	const [reading, setReading] = useState<AddStatus["reading"]>("Untracked");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	async function save(event: FormEvent) {
		event.preventDefault();
		if (disabled || busy) return;
		setBusy(true);
		setError("");
		const failure = await onAdd({ ownership, reading });
		setBusy(false);
		if (failure) setError(failure);
		else onClose();
	}
	return (
		<Dialog
			open
			onClose={() => {
				if (!busy) onClose();
			}}
			title="Add with status"
			description="Ownership and reading status are saved separately."
			placement="sheet"
			dismissible={!busy}
			footer={
				<>
					<Button variant="secondary" disabled={busy} onClick={onClose}>
						Cancel
					</Button>
					<Button
						type="submit"
						form={formId}
						loading={busy}
						loadingText="Adding…"
						disabled={disabled || busy}
					>
						Add book
					</Button>
				</>
			}
		>
			<div className={dialogs.bookHeader}>
				<span className={dialogs.bookTitle}>{result.title}</span>
				{result.author && (
					<span className={dialogs.bookAuthor}>{result.author}</span>
				)}
			</div>
			<form id={formId} className={dialogs.form} onSubmit={save}>
				<RadioGroup
					legend="Ownership"
					name={`add-ownership-${result.source}-${result.id}`}
					value={ownership}
					options={ownershipChoices}
					onChange={(value) => setOwnership(value as AddStatus["ownership"])}
					disabled={disabled || busy}
				/>
				<RadioGroup
					legend="Reading status"
					name={`add-reading-${result.source}-${result.id}`}
					value={reading}
					options={readingChoices}
					onChange={(value) => setReading(value as AddStatus["reading"])}
					disabled={disabled || busy}
				/>
				{error && (
					<div role="alert">
						<FieldError>{error}</FieldError>
					</div>
				)}
			</form>
		</Dialog>
	);
}
function SaveSeries({
	suggestion,
	disabled,
}: {
	suggestion: string;
	disabled: boolean;
}) {
	const library = useContext(LibraryContext);
	const [title, setTitle] = useState(suggestion);
	const [error, setError] = useState("");
	const [pending, setPending] = useState(false);
	const collection = library?.collection;
	if (!collection) return null;
	const clean = title.trim().replace(/\s+/g, " ");
	const saved = collection.wishes.some(
		(w) => seriesKey(w.title) === seriesKey(clean),
	);
	return (
		<details className={styles.genrePicker}>
			<summary>Save a series to Wishlist</summary>
			<form
				className={styles.section}
				onSubmit={async (event) => {
					event.preventDefault();
					if (!clean || saved || pending || disabled) return;
					setPending(true);
					setError("");
					try {
						await collection.addWish(clean, "Normal");
					} catch {
						setError(
							"Couldn’t save the series. Check your connection and try again.",
						);
					} finally {
						setPending(false);
					}
				}}
			>
				<label className={styles.field}>
					Series name
					<input
						className={styles.control}
						value={title}
						required
						maxLength={200}
						disabled={pending}
						onChange={(event) => {
							setTitle(event.target.value);
							setError("");
						}}
					/>
				</label>
				<p className={css.hint}>
					Save the whole series as one wish. Matching books and reading progress
					update automatically.
				</p>
				{saved ? (
					<p role="status">
						Already on your <Link to="/wishlist?view=series">Wishlist</Link>.
					</p>
				) : (
					<div className={styles.actions}>
						<Button type="submit" disabled={disabled || pending || !clean}>
							Save series
						</Button>
					</div>
				)}
				{error && <p role="alert">{error}</p>}
			</form>
		</details>
	);
}

export function CatalogueSearch({
	disabled: externallyDisabled,
	onSelect,
	current,
	refreshing = false,
	showManualLink = false,
	initialQuery = "",
	editingId,
	lookupPreview,
	autoSearch = false,
	onSearchActiveChange,
	onQueryChange,
}: {
	disabled: boolean;
	current: BookInput;
	refreshing?: boolean;
	showManualLink?: boolean;
	initialQuery?: string;
	editingId?: string;
	onSelect: (value: BookInput) => boolean;
	// Story-only injected lookup never invokes a real provider.
	lookupPreview?: (query: string) => Promise<LookupResult>;
	/** Runs the initial query once when mounted from a saved search. */
	autoSearch?: boolean;
	onSearchActiveChange?: (active: boolean) => void;
	onQueryChange?: (query: string) => void;
}) {
	const auth = useAuth();
	const disabled = externallyDisabled || (!auth && !lookupPreview);
	const [query, setQuery] = useState(initialQuery);
	const [busy, setBusy] = useState(false);
	const library = useContext(LibraryContext);
	const libraryRef = useRef(library);
	const { showSnackbar } = useSnackbar();
	const [scanning, setScanning] = useState(false);
	const searching = query.trim().length >= 2;
	useEffect(() => {
		libraryRef.current = library;
	}, [library]);
	useEffect(() => {
		onSearchActiveChange?.(searching);
	}, [searching, onSearchActiveChange]);
	const code = normalizeIsbn(query);
	const isIsbn = validIsbn(code);
	const duplicate = isIsbn
		? isbnMatch(
				code,
				library?.books ?? [],
				library?.collection?.archived ?? [],
				editingId,
			)
		: undefined;
	const [editions, setEditions] = useState<Record<string, number>>({});
	const [results, setResults] = useState<Candidate[][]>([]);
	const [searched, setSearched] = useState(false);
	const [page, setPage] = useState(0);
	const [hasMore, setHasMore] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);
	const [message, setMessage] = useState("");
	const [selected, setSelected] = useState<Candidate | null>(null);
	const [statusTarget, setStatusTarget] = useState<Candidate | null>(null);
	const [useCover, setUseCover] = useState(false);
	const [fields, setFields] = useState<MetadataField[]>([]);
	const [retrievedAt, setRetrievedAt] = useState("");
	const origin = useRef<HTMLButtonElement>(null);
	const differences = selected
		? metadataFields.filter((key) => selected[key] !== current[key])
		: [];
	const review = useRef<HTMLHeadingElement>(null);
	const formRef = useRef<HTMLFormElement>(null);
	const autoSearched = useRef(false);
	const generation = useRef(0);
	useEffect(
		() => () => {
			generation.current++;
		},
		[],
	);
	useEffect(() => {
		if (
			!autoSearch ||
			autoSearched.current ||
			disabled ||
			initialQuery.trim().length < 2
		)
			return;
		const frame = requestAnimationFrame(() => {
			autoSearched.current = true;
			formRef.current?.requestSubmit();
		});
		return () => cancelAnimationFrame(frame);
	}, [autoSearch, disabled, initialQuery]);
	async function scan() {
		if (disabled || busy || scanning || loadingMore) return;
		const request = ++generation.current;
		setScanning(true);
		setMessage("Opening camera…");
		try {
			const value = await scanBook();
			if (request !== generation.current) return;
			if (!value) {
				setMessage(
					"This barcode isn’t a valid book ISBN. Try the 978 or 979 barcode or enter an ISBN manually.",
				);
				return;
			}
			setQuery(value);
			onQueryChange?.(value);
			setResults([]);
			setSearched(false);
			setSelected(null);
			setPage(0);
			setHasMore(false);
			setMessage("Scanned " + value + ".");
		} catch (error) {
			if (request === generation.current) setMessage(scanFailure(error));
		} finally {
			if (request === generation.current) setScanning(false);
		}
	}
	async function search(event: FormEvent) {
		event.preventDefault();
		if (disabled || busy || scanning || loadingMore || duplicate) return;
		if (!isIsbn && /^(?:[0-9]{9}[0-9X]|[0-9]{13})$/.test(code)) {
			setMessage("Check the ISBN digits and try again.");
			return;
		}
		await performSearch(query.trim());
	}
	async function performSearch(term: string) {
		if (disabled || busy || scanning || loadingMore) return;
		const request = ++generation.current;
		setBusy(true);
		setSelected(null);
		setResults([]);
		setSearched(false);
		setPage(0);
		setHasMore(false);
		setMessage("Searching catalogue…");
		try {
			const data = await (lookupPreview ?? searchCatalogue)(term);
			if (request !== generation.current) return;
			setEditions({});
			const grouped = editionGroups(data.results);
			const count = grouped.reduce((total, group) => total + group.length, 0);
			setResults(grouped);
			setSearched(true);
			setHasMore(Boolean(data.hasMore));
			setRetrievedAt(new Date().toISOString());
			setMessage(
				[
					...data.warnings,
					data.results.length
						? count === 1
							? "1 edition found."
							: count +
								" editions found." +
								(grouped.length < count
									? " Grouped into " +
										grouped.length +
										(grouped.length === 1 ? " book." : " books.")
									: "")
						: "",
				]
					.filter(Boolean)
					.join(" "),
			);
		} catch (error) {
			if (request === generation.current)
				setMessage(
					error instanceof Error
						? error.message
						: "Search failed. Try again or use manual entry.",
				);
		} finally {
			if (request === generation.current) setBusy(false);
		}
	}
	function findMoreByAuthor(author: string) {
		const term = author.trim();
		if (!term) return;
		setQuery(term);
		onQueryChange?.(term);
		void performSearch(term);
	}
	async function loadMore() {
		if (disabled || busy || scanning || loadingMore || !hasMore) return;
		const request = ++generation.current;
		const nextPage = page + 1;
		setLoadingMore(true);
		setMessage("Loading more results…");
		try {
			const data = await (lookupPreview ?? searchCatalogue)(
				query.trim(),
				nextPage,
			);
			if (request !== generation.current) return;
			const merged = editionGroups([...results.flat(), ...data.results]);
			setResults(merged);
			setPage(nextPage);
			setHasMore(Boolean(data.hasMore));
			setRetrievedAt(new Date().toISOString());
			setMessage(
				[
					...data.warnings,
					data.results.length
						? `${merged.length} ${merged.length === 1 ? "book" : "books"} found.`
						: "No more results found.",
				].join(" "),
			);
		} catch (error) {
			if (request === generation.current)
				setMessage(
					error instanceof Error
						? error.message
						: "Search failed. Try again or use manual entry.",
				);
		} finally {
			if (request === generation.current) setLoadingMore(false);
		}
	}
	async function addCandidate(
		result: Candidate,
		status: AddStatus,
	): Promise<string | null> {
		if (!library) return "Library is unavailable.";
		const input = reviewedMetadata(
			emptyBook,
			result,
			metadataFields.filter((field) => !!result[field]),
			retrievedAt,
			true,
		);
		input.ownership = status.ownership;
		input.reading = status.reading;
		const error = Object.values(
			validateBook(input, [
				...library.books,
				...(library.collection?.archived ?? []),
			]),
		)[0];
		if (error) {
			setMessage(error);
			return error;
		}
		setMessage("");
		setBusy(true);
		try {
			const id = await library.saveBook(input);
			const destination =
				status.ownership === "Want to Buy" ? "wishlist" : "library";
			showSnackbar({
				message: `Added ${result.title} to your ${destination}.`,
				...(library.collection?.remove
					? {
							actionLabel: "Undo",
							onAction: async () => {
								const current = libraryRef.current;
								const book = current?.books.find((item) => item.id === id);
								if (!book || !current?.collection?.remove) return;
								await current.collection.remove(book);
								setMessage(`Removed ${result.title} from your library.`);
							},
						}
					: {}),
			});
			return null;
		} catch {
			const failure =
				"Couldn’t save this book. Review the edition or try again.";
			setMessage(failure);
			return failure;
		} finally {
			setBusy(false);
		}
	}
	return (
		<section
			className={styles.section}
			aria-label={refreshing ? "Refresh book metadata" : "Find a book"}
		>
			{!auth && !lookupPreview && (
				<p>Catalogue lookup is unavailable in preview. Use manual entry.</p>
			)}
			<form
				ref={formRef}
				className={css.search}
				onSubmit={search}
				aria-busy={busy}
			>
				<label className={styles.field}>
					Search by title, author or ISBN
					<input
						name="catalogue-query"
						placeholder="Title, author or ISBN"
						className={styles.control}
						value={query}
						onChange={(e) => {
							const value = e.target.value;
							setQuery(value);
							onQueryChange?.(value);
							setResults([]);
							setSearched(false);
							setSelected(null);
							setPage(0);
							setHasMore(false);
							setMessage("");
						}}
						minLength={2}
						maxLength={200}
						required
						disabled={disabled || busy || scanning || loadingMore}
					/>
				</label>
				<div className={styles.actions}>
					<Button
						type="submit"
						startIcon={<Search aria-hidden="true" />}
						loading={busy}
						loadingText="Searching…"
						disabled={
							disabled || busy || scanning || loadingMore || !!duplicate
						}
					>
						Search
					</Button>
					{showManualLink && (
						<Link className={css.source} to="/library/new">
							Add manually
						</Link>
					)}
					{androidScanner && (
						<Button
							variant="secondary"
							startIcon={<ScanBarcode aria-hidden="true" />}
							disabled={disabled || busy || scanning}
							onClick={scan}
						>
							Scan ISBN
						</Button>
					)}
				</div>
				{androidScanner && (
					<p className={styles.muted}>
						The camera reads the barcode on your device. Choose Search to send
						the ISBN to the catalogue.
					</p>
				)}
			</form>
			<p className={css.privacy}>
				We share only the title and author or ISBN you enter — never your notes
				or library.
			</p>
			{message && <p role="status">{message}</p>}
			{showManualLink &&
				!lookupPreview &&
				!selected &&
				!isIsbn &&
				query.trim().length >= 2 && (
					<SaveSeries
						key={query}
						suggestion={query.trim()}
						disabled={
							disabled || busy || scanning || Boolean(library?.sync?.readOnly)
						}
					/>
				)}
			{busy && results.length === 0 && <BookGridSkeleton />}
			{searched && !busy && !selected && !results.length && (
				<div className={css.empty}>
					<p>
						No editions found. Try another title, author or ISBN, or add the
						book manually.
					</p>
					{showManualLink && (
						<Link className={styles.actionLink} to="/library/new">
							Add manually
						</Link>
					)}
				</div>
			)}
			{duplicate ? (
				<div role="status">
					{duplicate.archived
						? "Already archived. Restore this book from the Library archive."
						: "Already in your library."}{" "}
					<Link
						to={
							duplicate.archived ? "/library" : "/library/" + duplicate.book.id
						}
					>
						{duplicate.book.title}
					</Link>
				</div>
			) : (
				isIsbn &&
				current.isbn !== code && (
					<div className={styles.actions}>
						<Button
							variant="secondary"
							disabled={disabled || busy || scanning}
							onClick={() => {
								if (onSelect({ ...current, isbn: code }))
									setMessage(
										"ISBN added to your draft. Review and save the book.",
									);
							}}
						>
							Use ISBN for manual entry
						</Button>
					</div>
				)
			)}
			<div hidden={!!selected || results.length === 0}>
				<BookGrid>
					{results.map((group) => {
						const first = group[0];
						const groupId = first.source + "-" + first.id;
						const result = group[editions[groupId] ?? 0] ?? first;
						const existing =
							library && !refreshing && !lookupPreview
								? libraryMatch(
										result,
										library.books,
										library.collection?.archived ?? [],
										editingId,
									)
								: undefined;
						return (
							<article className={styles.cardShell} key={groupId}>
								<div className={styles.card}>
									<BookFace
										book={{
											title: result.title,
											author: result.author ?? "",
											cover: result.image
												? {
														source: result.source,
														id: result.id,
														url: result.url,
														image: result.image,
													}
												: undefined,
										}}
									/>
								</div>

								{group.length > 1 && (
									<label className={styles.field}>
										{group.length} editions
										<select
											aria-label={"Choose edition of " + first.title}
											className={styles.control}
											value={editions[groupId] ?? 0}
											disabled={busy || scanning}
											onChange={(event) =>
												setEditions({
													...editions,
													[groupId]: Number(event.target.value),
												})
											}
										>
											{group.map((edition, index) => (
												<option key={edition.source + edition.id} value={index}>
													{[
														index + 1,
														edition.published?.slice(0, 4),
														edition.format,
														edition.language,
														edition.publisher,
														edition.isbn,
														edition.source,
													]
														.filter(Boolean)
														.join(" · ")}
												</option>
											))}
										</select>
									</label>
								)}
								<p className={css.hint}>
									{[
										[result.published?.slice(0, 4), result.publisher]
											.filter(Boolean)
											.join(", "),
										result.format,
										result.language,
										result.isbn && "ISBN " + result.isbn,
									]
										.filter(Boolean)
										.join(" · ")}
								</p>
								<MetadataSource metadata={result} />
								<div className={styles.shelfActions}>
									{existing ? (
										<>
											<p className={css.hint}>
												{existing.archived
													? "Already archived. Restore it from Settings → Archived books."
													: existing.book.ownership === "Want to Buy"
														? `On your wishlist · ${existing.book.reading}`
														: `In your library · ${existing.book.ownership} · ${existing.book.reading}`}
											</p>
											{!existing.archived && (
												<>
													<QuickLogButton
														book={existing.book}
														showLabel
														label="Set status"
													/>
													<Link
														className={
															styles.actionLink + " " + styles.secondaryLink
														}
														to={"/library/" + existing.book.id}
													>
														View book
													</Link>
												</>
											)}
										</>
									) : (
										<>
											{library &&
												!refreshing &&
												!library.drafts.new &&
												!lookupPreview &&
												(showManualLink
													? ["library", "wish"]
													: ["library"]
												).map((destination) => (
													<Button
														key={destination}
														variant={
															destination === "wish" ? "secondary" : "primary"
														}
														disabled={
															disabled ||
															busy ||
															scanning ||
															loadingMore ||
															library.sync?.readOnly
														}
														onClick={() => {
															void addCandidate(
																result,
																destination === "wish"
																	? wishlistStatus
																	: libraryStatus,
															);
														}}
													>
														{destination === "wish"
															? "Save to wishlist"
															: "Add to library"}
													</Button>
												))}
											{library &&
												!refreshing &&
												!library.drafts.new &&
												!lookupPreview && (
													<Button
														variant="secondary"
														disabled={
															disabled ||
															busy ||
															scanning ||
															loadingMore ||
															library.sync?.readOnly
														}
														onClick={() => setStatusTarget(result)}
													>
														Add with status
													</Button>
												)}
											<Button
												variant="secondary"
												disabled={disabled || busy || scanning || loadingMore}
												aria-label={[
													"Review edition",
													result.title,
													result.published,
													result.format,
													result.isbn,
												]
													.filter(Boolean)
													.join(", ")}
												onClick={(event) => {
													origin.current = event.currentTarget;
													setSelected(result);
													setUseCover(false);
													setFields(
														metadataFields.filter(
															(field) =>
																Boolean(result[field]) &&
																result[field] !== current[field],
														),
													);
													requestAnimationFrame(() => review.current?.focus());
												}}
											>
												Review edition
											</Button>
										</>
									)}
									{result.author && (
										<Button
											variant="secondary"
											disabled={disabled || busy || scanning || loadingMore}
											aria-label={`More by author: ${result.author}`}
											onClick={() => findMoreByAuthor(result.author ?? "")}
										>
											More by author
										</Button>
									)}
								</div>
							</article>
						);
					})}
				</BookGrid>
				{hasMore && (
					<div className={css.loadMore}>
						<Button
							variant="secondary"
							loading={loadingMore}
							loadingText="Loading more…"
							disabled={disabled || busy || scanning}
							onClick={loadMore}
						>
							Load more results
						</Button>
					</div>
				)}
			</div>
			{selected && (
				<div className={css.review}>
					<h3 ref={review} tabIndex={-1}>
						Review this edition
					</h3>
					<p>
						<strong>{selected.title}</strong>
						{selected.author && " — " + selected.author}
					</p>
					<p className={css.hint}>
						{[
							selected.publisher,
							selected.published,
							selected.format,
							selected.language,
							selected.series && "Series: " + selected.series,
							selected.communityRating &&
								Number(selected.communityRating.toFixed(2)) + " / 5",
							selected.ratingsCount &&
								selected.ratingsCount.toLocaleString() + " ratings",
						]
							.filter(Boolean)
							.join(" · ")}
					</p>
					<p>
						{differences.length
							? "Choose which changes to apply."
							: "The edition matches your book details."}{" "}
						Your notes, reading history and ownership stay unchanged.
					</p>
					<Button
						variant="secondary"
						onClick={() => {
							setSelected(null);
							requestAnimationFrame(() => origin.current?.focus());
						}}
					>
						Back to results
					</Button>
					{differences.length > 0 && (
						<fieldset
							className={styles.fieldset}
							disabled={disabled || busy || scanning}
						>
							<legend>Metadata changes</legend>
							{differences.map((field) => (
								<label className={css.choice} key={field}>
									<input
										type="checkbox"
										checked={fields.includes(field)}
										onChange={(e) =>
											setFields((previous) =>
												e.target.checked
													? [...previous, field]
													: previous.filter((x) => x !== field),
											)
										}
									/>
									<span>
										<strong>{labels[field]}</strong>
										{current[field] && (
											<span className={css.previous}>
												Current: {current[field]}
											</span>
										)}
										<span className={css.proposed}>
											{selected[field] || "Clear this field"}
										</span>
									</span>
								</label>
							))}
						</fieldset>
					)}
					{selected.image ? (
						<>
							<label className={css.choice}>
								<input
									type="checkbox"
									checked={useCover}
									disabled={disabled || busy || scanning}
									onChange={(e) => setUseCover(e.target.checked)}
								/>
								Use this edition’s cover
								{current.cover ? " in place of the current cover" : ""}.
								Previewing and displaying it contacts {selected.source}.
							</label>
							{useCover && (
								<img
									key={selected.image}
									src={selected.image}
									referrerPolicy="no-referrer"
									width="100"
									alt="Selected edition cover"
									onError={() => {
										setUseCover(false);
										setMessage(
											"Cover unavailable. Try again or upload your own image.",
										);
									}}
								/>
							)}
						</>
					) : (
						<p>No cover supplied. You can upload one in the book form.</p>
					)}
					<MetadataSource metadata={selected} />
					<p>
						Apply to update the draft and its source. Save the book to keep your
						changes.
					</p>
					<Button
						disabled={disabled || busy || scanning}
						onClick={() => {
							if (
								!onSelect(
									reviewedMetadata(
										current,
										selected,
										fields,
										retrievedAt,
										useCover,
									),
								)
							)
								return;
							setSelected(null);
							setMessage(
								"Reviewed metadata added to your draft. Review the form before saving.",
							);
						}}
					>
						Apply reviewed metadata
					</Button>
				</div>
			)}
			{statusTarget && (
				<AddStatusDialog
					result={statusTarget}
					disabled={
						disabled ||
						busy ||
						scanning ||
						loadingMore ||
						Boolean(library?.sync?.readOnly)
					}
					onClose={() => setStatusTarget(null)}
					onAdd={(status) => addCandidate(statusTarget, status)}
				/>
			)}
		</section>
	);
}
