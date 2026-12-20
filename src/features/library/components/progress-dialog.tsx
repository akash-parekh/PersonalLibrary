import { type FormEvent, useId, useState } from "react";

import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog/Dialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { useSnackbar } from "@/components/ui/snackbar/snackbar-context";
import {
	type Book,
	type BookInput,
	progressPercent,
	progressSummary,
	validateBook,
} from "../book-model";
import { useLibrary } from "../library-context";
import styles from "./book-dialogs.module.css";

/**
 * Reading progress editor with live percentage, validation and a Mark as Read
 * confirmation. Reused from book details instead of inline form copies.
 */
export function ProgressDialog({
	open,
	onClose,
	book,
}: {
	open: boolean;
	onClose: () => void;
	book: Book;
}) {
	if (!open) return null;
	return (
		<ProgressDialogContent
			key={`${book.id}:${book.progress}:${book.totalPages}:${book.reading}`}
			book={book}
			onClose={onClose}
		/>
	);
}

function ProgressDialogContent({
	onClose,
	book,
}: {
	onClose: () => void;
	book: Book;
}) {
	const { updateBook, saving } = useLibrary();
	const online = useOnlineStatus();
	const { showSnackbar } = useSnackbar();
	const formId = useId();
	const [progress, setProgress] = useState(book.progress);
	const [totalPages, setTotalPages] = useState(book.totalPages);
	const [confirmingRead, setConfirmingRead] = useState(false);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const disabled = !online || Boolean(saving) || busy;

	const base: BookInput = { ...book };
	const candidate: BookInput = {
		...base,
		progress,
		totalPages,
		progressUnit: book.progressUnit,
	};
	const validation = validateBook(candidate, [], book.id);
	const errors = {
		progress: validation.progress,
		totalPages: validation.totalPages,
	};
	const percent = progressPercent(progress, book.progressUnit, totalPages);
	const invalid = Boolean(errors.progress || errors.totalPages);

	function close() {
		if (!busy) onClose();
	}

	async function save(event: FormEvent) {
		event.preventDefault();
		if (disabled) return;
		if (invalid) {
			setError("Check the highlighted progress values before saving.");
			return;
		}
		setBusy(true);
		setError("");
		try {
			const saved = await updateBook(book.id, { progress, totalPages });
			onClose();
			showSnackbar({
				message: `Progress updated for “${book.title}”.`,
				actionLabel: "Undo",
				onAction: async () => {
					await updateBook(
						book.id,
						{ progress: book.progress, totalPages: book.totalPages },
						saved.version,
					);
				},
			});
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Progress wasn’t saved. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	async function markRead() {
		if (disabled) return;
		setBusy(true);
		setError("");
		try {
			const saved = await updateBook(book.id, { reading: "Read" });
			onClose();
			showSnackbar({
				message: `Marked “${book.title}” as Read.`,
				actionLabel: "Undo",
				onAction: async () => {
					await updateBook(book.id, { reading: book.reading }, saved.version);
				},
			});
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Reading status wasn’t saved. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	const header = (
		<div className={styles.bookHeader}>
			<span className={styles.bookTitle}>{book.title}</span>
			{book.author && <span className={styles.bookAuthor}>{book.author}</span>}
		</div>
	);

	if (confirmingRead) {
		return (
			<Dialog
				open
				onClose={close}
				title="Mark as Read?"
				description="Confirm the reading status change."
				size="sm"
				dismissible={!busy}
				footer={
					<>
						<Button
							variant="secondary"
							disabled={busy}
							onClick={() => setConfirmingRead(false)}
						>
							Back
						</Button>
						<Button
							loading={busy}
							loadingText="Saving…"
							disabled={disabled}
							onClick={() => void markRead()}
						>
							Mark as Read
						</Button>
					</>
				}
			>
				{header}
				<p className={styles.notice}>
					This sets Reading status to Read. Your ownership, progress, notes and
					reading history stay unchanged.
				</p>
				{!online && (
					<p className={styles.notice}>
						You’re offline. Reconnect to change reading status.
					</p>
				)}
				{error && (
					<div role="alert">
						<FieldError>{error}</FieldError>
					</div>
				)}
			</Dialog>
		);
	}

	return (
		<Dialog
			open
			onClose={close}
			title="Update reading progress"
			description="Saved separately from ownership and reading status."
			placement="sheet"
			dismissible={!busy}
			footer={
				<>
					<Button variant="secondary" disabled={busy} onClick={close}>
						Cancel
					</Button>
					{book.reading !== "Read" && (
						<Button
							variant="secondary"
							disabled={disabled}
							onClick={() => setConfirmingRead(true)}
						>
							Mark as Read
						</Button>
					)}
					<Button
						type="submit"
						form={formId}
						loading={busy}
						loadingText="Saving…"
						disabled={disabled}
					>
						Save progress
					</Button>
				</>
			}
		>
			{header}
			<p className={styles.notice}>
				{percent === null
					? "Add a total page count to calculate a percentage."
					: `${progressSummary(candidate)} read.`}
			</p>
			{!online && (
				<p className={styles.notice}>
					You’re offline. Reconnect to update reading progress.
				</p>
			)}
			<form id={formId} className={styles.form} onSubmit={save} noValidate>
				<div className={styles.row}>
					<label className={styles.field}>
						{book.progressUnit === "percent"
							? "Percentage read"
							: "Current page"}
						<input
							id="progress"
							name="progress"
							className={styles.control}
							type="number"
							inputMode="numeric"
							min={0}
							max={book.progressUnit === "percent" ? 100 : undefined}
							step={1}
							value={progress}
							disabled={disabled}
							aria-invalid={errors.progress ? true : undefined}
							aria-describedby={errors.progress ? "progress-error" : undefined}
							onChange={(event) => setProgress(event.target.value)}
						/>
						{errors.progress && (
							<span id="progress-error">
								<FieldError>{errors.progress}</FieldError>
							</span>
						)}
					</label>
					{book.progressUnit === "pages" && (
						<label className={styles.field}>
							Total pages (optional)
							<input
								id="totalPages"
								name="totalPages"
								className={styles.control}
								type="number"
								inputMode="numeric"
								min={1}
								step={1}
								value={totalPages}
								disabled={disabled}
								aria-invalid={errors.totalPages ? true : undefined}
								aria-describedby={
									errors.totalPages ? "totalPages-error" : undefined
								}
								onChange={(event) => setTotalPages(event.target.value)}
							/>
							{errors.totalPages && (
								<span id="totalPages-error">
									<FieldError>{errors.totalPages}</FieldError>
								</span>
							)}
						</label>
					)}
				</div>
				<div className={styles.progressPreview}>
					<div className={styles.percentReadout} aria-live="polite">
						<span>Reading progress</span>
						<strong>{percent === null ? "—" : percent + "%"}</strong>
					</div>
					<progress
						className={styles.progressBar}
						aria-label="Reading progress preview"
						value={percent ?? 0}
						max={100}
					/>
					<p className={styles.progressHint}>{progressSummary(candidate)}</p>
				</div>
				{error && (
					<div role="alert">
						<FieldError>{error}</FieldError>
					</div>
				)}
			</form>
		</Dialog>
	);
}
