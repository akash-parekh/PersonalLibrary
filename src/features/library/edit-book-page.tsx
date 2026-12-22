import { Search } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import {
	useBeforeUnload,
	useNavigate,
	useParams,
	useSearchParams,
} from "react-router";
import { fileError } from "@/backend/covers";
import NotFoundPage from "@/components/not-found-page";
import { ErrorState } from "@/components/shared/page-state/PageState";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { CatalogueSearch } from "@/features/metadata/catalogue-search";
import {
	type BookInput,
	emptyBook,
	ownershipOptions,
	priorityOptions,
	progressPercent,
	progressSummary,
	readingOptions,
	validateBook,
} from "./book-model";
import { CoverPreview } from "./components/cover-preview";
import { PageHeader, SessionNotice } from "./components/library-ui";
import styles from "./components/library-ui.module.css";
import { useLibrary } from "./library-context";

type PendingConfirm = {
	title: string;
	description: string;
	confirmLabel: string;
	tone?: "default" | "danger";
	onConfirm: () => void | Promise<void>;
};

export default function EditBookPage() {
	const { bookId } = useParams();
	const [params] = useSearchParams();
	const prefillSeries = bookId
		? ""
		: (params.get("series") ?? "").trim().slice(0, 200);
	const online = useOnlineStatus();
	const [coverError, setCoverError] = useState("");
	const [saveError, setSaveError] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
	const navigate = useNavigate();
	const { books, drafts, setDraft, saveBook, saving, reloadBooks } =
		useLibrary();
	const book = books.find((item) => item.id === bookId);
	const baseVersion = useRef(book?.version);
	const draftKey = bookId ?? "new";
	const input =
		drafts[draftKey] ??
		book ??
		(prefillSeries ? { ...emptyBook, series: prefillSeries } : emptyBook);
	const [errors, setErrors] = useState<
		Partial<Record<keyof BookInput, string>>
	>({});
	const form = useRef<HTMLFormElement>(null);
	const catalogue = useRef<HTMLDetailsElement>(null);
	const coverSection = useRef<HTMLDetailsElement>(null);
	function focusField(key: string) {
		const field = form.current?.querySelector<HTMLElement>("#" + key);
		for (
			let section = field?.closest("details");
			section;
			section = section.parentElement?.closest("details")
		)
			section.open = true;
		field?.focus();
		field?.scrollIntoView({ block: "center" });
	}
	const dirty = drafts[draftKey] !== undefined;
	useBeforeUnload((event) => {
		if (dirty) {
			event.preventDefault();
			event.returnValue = "";
		}
	});
	function change(
		key: Exclude<keyof BookInput, "metadata" | "cover">,
		value: string,
	) {
		const next = { ...input, [key]: value };
		setDraft(draftKey, next);
		if (Object.keys(errors).length)
			setErrors(validateBook(next, books, bookId));
	}
	async function submit(event: FormEvent) {
		event.preventDefault();
		if (!online || submitting || saving) return;
		setSaveError("");
		const nextErrors = validateBook(input, books, bookId);
		setErrors(nextErrors);
		if (Object.keys(nextErrors).length) {
			requestAnimationFrame(() => {
				const first = Object.keys(nextErrors)[0];
				focusField(first);
			});
			return;
		}
		setSubmitting(true);
		try {
			const id = await saveBook(input, bookId, baseVersion.current);
			setDraft(draftKey, undefined);
			navigate(`/library/${id}`, { state: { saved: true } });
		} catch (error) {
			requestAnimationFrame(() =>
				document.getElementById("save-error")?.focus(),
			);
			setSaveError(
				error instanceof Error ? error.message : "Try saving again.",
			);
		} finally {
			setSubmitting(false);
		}
	}
	function discardAndLeave() {
		setDraft(draftKey, undefined);
		navigate(bookId ? `/library/${bookId}` : "/library");
	}
	function cancel() {
		if (!dirty) {
			discardAndLeave();
			return;
		}
		setConfirm({
			title: "Discard this draft?",
			description: bookId
				? "Your unsaved changes to this book won’t be saved."
				: "This new book won’t be added to your library.",
			confirmLabel: "Discard draft",
			tone: "danger",
			onConfirm: discardAndLeave,
		});
	}
	function field(
		key: Exclude<keyof BookInput, "metadata" | "cover">,
		label: string,
		options?: { type?: string; min?: number; max?: number; help?: string },
	) {
		const error = errors[key];
		const hint = options?.help;
		const helpId = `${key}-help`;
		const errorId = `${key}-error`;
		return (
			<div className={styles.field}>
				<label htmlFor={key}>
					{label}
					{key === "title" ? " (required)" : ""}
				</label>
				<input
					id={key}
					name={key}
					className={styles.control}
					value={input[key]}
					type={options?.type ?? "text"}
					min={options?.min}
					max={options?.max}
					required={key === "title"}
					aria-invalid={error ? true : undefined}
					aria-describedby={
						[hint ? helpId : "", error ? errorId : ""]
							.filter(Boolean)
							.join(" ") || undefined
					}
					onChange={(event) => change(key, event.target.value)}
				/>
				{hint && (
					<p id={helpId} className={styles.muted}>
						{hint}
					</p>
				)}
				{error && <FieldError id={errorId}>{error}</FieldError>}
			</div>
		);
	}
	function select(
		key: "ownership" | "reading" | "priority",
		label: string,
		options: readonly string[],
	) {
		return (
			<label className={styles.field}>
				{label}
				<select
					name={key}
					className={styles.control}
					value={input[key]}
					onChange={(event) => change(key, event.target.value)}
				>
					{options.map((option) => (
						<option key={option}>{option}</option>
					))}
				</select>
			</label>
		);
	}
	if (bookId && !book) return <NotFoundPage book />;
	return (
		<div className={styles.page} key={draftKey}>
			<PageHeader title={bookId ? "Edit book" : "Add a book"} add={false} />
			<SessionNotice />
			<details ref={catalogue} className={styles.lookup}>
				<summary>
					{bookId ? "Refresh from catalogue" : "Search the catalogue"}
				</summary>
				<CatalogueSearch
					disabled={!online || submitting || Boolean(saving)}
					current={input}
					refreshing={Boolean(bookId)}
					editingId={bookId}
					initialQuery={book?.isbn || book?.title || ""}
					onSelect={(details) => {
						const applyDetails = () => {
							setDraft(draftKey, { ...input, ...details });
							setErrors({});
							if (catalogue.current) catalogue.current.open = false;
							if (details.cover !== input.cover && coverSection.current)
								coverSection.current.open = true;
							requestAnimationFrame(() => focusField("title"));
						};
						if (dirty || Boolean(bookId)) {
							setConfirm({
								title: "Apply catalogue details to this draft?",
								description:
									"The selected metadata replaces matching fields in this draft. Review and save the book to commit them.",
								confirmLabel: "Apply details",
								onConfirm: applyDetails,
							});
							return false;
						}
						applyDetails();
						return true;
					}}
				/>
			</details>
			{saveError && (
				<div id="save-error" tabIndex={-1}>
					<ErrorState
						title="Book wasn’t saved"
						message={`${saveError} Your draft is still here.`}
						onRetry={
							online && !saveError.includes("changed or is no longer available")
								? () => form.current?.requestSubmit()
								: undefined
						}
					>
						{saveError.includes("changed or is no longer available") &&
							reloadBooks && (
								<Button
									variant="secondary"
									disabled={!online || submitting}
									onClick={() => {
										setConfirm({
											title: "Review the latest saved book?",
											description:
												"Your unsaved draft will be discarded and replaced by the latest saved version.",
											confirmLabel: "Discard and review",
											tone: "danger",
											onConfirm: async () => {
												setSubmitting(true);
												try {
													if (await reloadBooks()) {
														setDraft(draftKey, undefined);
														navigate(`/library/${bookId}`);
													}
												} finally {
													setSubmitting(false);
												}
											},
										});
									}}
								>
									Discard draft and review saved book
								</Button>
							)}
					</ErrorState>
				</div>
			)}
			<form
				ref={form}
				noValidate
				onSubmit={submit}
				className={styles.panel + " " + styles.editor}
			>
				{Object.keys(errors).length > 0 && (
					<div role="alert" tabIndex={-1} className={styles.notice}>
						<h2>Check these details</h2>
						<ul>
							{Object.entries(errors).map(([key, error]) => (
								<li key={key}>
									<a
										href={`#${key}`}
										onClick={(event) => {
											event.preventDefault();
											focusField(key);
										}}
									>
										{error}
									</a>
								</li>
							))}
						</ul>
					</div>
				)}
				<fieldset
					disabled={!online || submitting || saving}
					className={styles.fieldset}
				>
					<legend>Book information</legend>
					<div className={styles.fields}>
						{field("title", "Title")}
						{field("author", "Author")}
					</div>
				</fieldset>
				<details
					open={Boolean(bookId) || Boolean(prefillSeries)}
					className={styles.optional}
				>
					<summary>More details (optional)</summary>
					<fieldset
						disabled={!online || submitting || saving}
						className={styles.fieldset}
					>
						<legend>Your collection</legend>

						<div className={styles.fields}>
							{select("ownership", "Ownership", ownershipOptions)}
							{select("reading", "Reading status", readingOptions)}
							{input.ownership === "Want to Buy" &&
								select("priority", "Purchase priority", priorityOptions)}
						</div>
					</fieldset>
					<details open={Boolean(prefillSeries)} className={styles.optional}>
						<summary>Edition and genre</summary>
						<fieldset
							className={styles.fields}
							disabled={!online || submitting || saving}
							aria-label="Edition and genre"
						>
							{field("isbn", "ISBN", {
								help: "10 or 13 digits. Spaces and hyphens are fine.",
							})}
							{field("genre", "Genre")}
							{field("series", "Series")}
							{field("totalPages", "Total pages", { type: "number", min: 1 })}
						</fieldset>
					</details>
					<details ref={coverSection} className={styles.optional}>
						<summary>Book cover{input.cover ? " · Added" : ""}</summary>
						<div className={styles.section}>
							{input.cover && (
								<>
									<CoverPreview book={input} />
									<Button
										variant="secondary"
										disabled={!online || submitting || saving}
										onClick={() => {
											setCoverError("");
											setDraft(draftKey, { ...input, cover: undefined });
										}}
									>
										Remove cover
									</Button>
								</>
							)}
							<label className={styles.field}>
								Choose a private cover
								<input
									type="file"
									className={styles.control}
									accept="image/jpeg,image/png,image/webp"
									disabled={!online || submitting || saving}
									aria-describedby="cover-help"
									onChange={(e) => {
										const file = e.target.files?.[0];
										e.target.value = "";
										if (!file) return;
										const error = fileError(file);
										setCoverError(error);
										if (!error)
											setDraft(draftKey, {
												...input,
												cover: { source: "Draft", file },
											});
									}}
								/>
							</label>
							<p id="cover-help">
								JPEG, PNG or WebP up to 5 MB. Changes take effect when you save
								the book.
							</p>
							{coverError && <p role="alert">{coverError}</p>}
						</div>
					</details>
					<details className={styles.optional}>
						<summary>Reading progress and dates</summary>
						<fieldset
							className={styles.fields}
							disabled={!online || submitting || saving}
							aria-label="Reading progress and dates"
						>
							<label className={styles.field}>
								Progress unit
								<select
									className={styles.control}
									value={input.progressUnit}
									onChange={(event) => {
										setErrors((previous) => {
											const rest = { ...previous };
											delete rest.progress;
											return rest;
										});
										setDraft(draftKey, {
											...input,
											progressUnit: event.target
												.value as BookInput["progressUnit"],
											progress: "",
										});
									}}
								>
									<option value="pages">Pages</option>
									<option value="percent">Percentage</option>
								</select>
							</label>
							{field(
								"progress",
								input.progressUnit === "pages"
									? "Pages read"
									: "Percentage read",
								{
									type: "number",
									min: 0,
									max: input.progressUnit === "percent" ? 100 : undefined,
									help: "Changing units clears progress.",
								},
							)}
							<label className={styles.field}>
								Rating
								<select
									className={styles.control}
									id="rating"
									value={input.rating}
									onChange={(event) => change("rating", event.target.value)}
								>
									<option value="">Not rated</option>
									{[1, 2, 3, 4, 5].map((number) => (
										<option key={number} value={number}>
											{number} / 5
										</option>
									))}
								</select>
							</label>
							{field("started", "Started reading", { type: "date" })}
							{field("finished", "Finished reading", { type: "date" })}
						</fieldset>
						<div className={styles.progressPreview}>
							<p className={styles.muted} role="status">
								{input.progress === ""
									? "Enter progress and total pages to preview your reading percentage."
									: progressSummary(input)}
							</p>
							{progressPercent(
								input.progress,
								input.progressUnit,
								input.totalPages,
							) !== null && (
								<progress
									className={styles.progressBar}
									aria-label="Reading progress preview"
									value={
										progressPercent(
											input.progress,
											input.progressUnit,
											input.totalPages,
										) ?? 0
									}
									max={100}
								/>
							)}
						</div>
					</details>
					<details className={styles.optional}>
						<summary>Private notes</summary>
						<label className={styles.field}>
							Notes (only visible to you)
							<textarea
								disabled={!online || submitting || saving}
								className={styles.control}
								rows={5}
								value={input.notes}
								placeholder="Quotes, thoughts or where you left off"
								onChange={(event) => change("notes", event.target.value)}
							/>
						</label>
					</details>
				</details>
				<div className={styles.actions + " " + styles.saveBar}>
					<Button
						loading={submitting}
						loadingText="Saving…"
						type="submit"
						disabled={!online || submitting || saving}
					>
						{bookId ? "Save changes" : "Add to library"}
					</Button>
					{!bookId && (
						<Button
							variant="secondary"
							startIcon={<Search aria-hidden="true" />}
							disabled={!online || submitting || saving}
							onClick={() => {
								if (!catalogue.current) return;
								catalogue.current.open = true;
								catalogue.current.scrollIntoView({ block: "start" });
								requestAnimationFrame(() =>
									catalogue.current
										?.querySelector<HTMLInputElement>("input")
										?.focus(),
								);
							}}
						>
							Find edition
						</Button>
					)}
					<Button
						disabled={submitting || saving}
						variant="secondary"
						onClick={cancel}
					>
						Cancel
					</Button>
				</div>
			</form>
			{confirm && (
				<ConfirmDialog
					open
					title={confirm.title}
					description={confirm.description}
					confirmLabel={confirm.confirmLabel}
					tone={confirm.tone ?? "default"}
					onCancel={() => setConfirm(null)}
					onConfirm={() => {
						const pending = confirm;
						setConfirm(null);
						void pending.onConfirm();
					}}
				/>
			)}
		</div>
	);
}
