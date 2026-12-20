import { ListPlus } from "lucide-react";
import { type FormEvent, useId, useState } from "react";

import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog/Dialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { IconButton } from "@/components/ui/icon-button";
import {
	RadioGroup,
	type RadioGroupOption,
} from "@/components/ui/radio-group/RadioGroup";
import { useSnackbar } from "@/components/ui/snackbar/snackbar-context";
import { type Book, ownershipOptions, readingOptions } from "../book-model";
import { useLibrary, useOptionalLibrary } from "../library-context";
import styles from "./book-dialogs.module.css";

const ownershipChoices: readonly RadioGroupOption[] = ownershipOptions.map(
	(value) => ({
		value,
		label: value,
		description:
			value === "Owned"
				? "On your shelves."
				: value === "Want to Buy"
					? "On your wishlist."
					: "Not in your collection.",
	}),
);

const readingDescriptions: Record<(typeof readingOptions)[number], string> = {
	Untracked: "Not tracking this book yet.",
	"Want to Read": "On your list to read next.",
	Reading: "Currently reading.",
	Read: "Finished.",
	"On Hold": "Paused for now.",
	"Did Not Finish": "Stopped before the end.",
};

const readingChoices: readonly RadioGroupOption[] = readingOptions.map(
	(value) => ({
		value,
		label: value,
		description: readingDescriptions[value],
	}),
);

/**
 * One-tap status picker for library cards, rows and details.
 * Ownership and reading status are saved independently and can be undone.
 */
export function QuickLogButton({
	book,
	showLabel = false,
	label,
	className,
}: {
	book: Book;
	showLabel?: boolean;
	/** Overrides the visible and accessible action label, e.g. "Change reading". */
	label?: string;
	className?: string;
}) {
	const library = useOptionalLibrary();
	const online = useOnlineStatus();
	const [open, setOpen] = useState(false);
	if (!library) return null;
	const actionLabel = label ?? "Log status";
	const disabled =
		!online || Boolean(library.sync?.readOnly) || Boolean(library.saving);
	const openDialog = () => {
		if (!disabled) setOpen(true);
	};

	return (
		<>
			{showLabel ? (
				<Button
					variant="secondary"
					size="sm"
					startIcon={<ListPlus aria-hidden="true" />}
					className={className}
					aria-label={label ? `${label} for ${book.title}` : undefined}
					disabled={disabled}
					onClick={openDialog}
				>
					{actionLabel}
				</Button>
			) : (
				<IconButton
					icon={<ListPlus aria-hidden="true" />}
					aria-label={`${actionLabel} for ${book.title}`}
					title={actionLabel}
					variant="secondary"
					size="sm"
					disabled={disabled}
					className={className}
					onClick={openDialog}
				/>
			)}
			{open && (
				<QuickLogDialog
					book={book}
					actionLabel={actionLabel}
					onClose={() => setOpen(false)}
				/>
			)}
		</>
	);
}

function QuickLogDialog({
	book,
	actionLabel,
	onClose,
}: {
	book: Book;
	actionLabel: string;
	onClose: () => void;
}) {
	const { updateBook, saving } = useLibrary();
	const online = useOnlineStatus();
	const { showSnackbar } = useSnackbar();
	const formId = useId();
	const [ownership, setOwnership] = useState<string>(book.ownership);
	const [reading, setReading] = useState<string>(book.reading);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const disabled = !online || Boolean(saving) || busy;
	const changed = ownership !== book.ownership || reading !== book.reading;

	async function save(event: FormEvent) {
		event.preventDefault();
		if (disabled || !changed) return;
		setBusy(true);
		setError("");
		const previous = {
			ownership: book.ownership,
			reading: book.reading,
		};
		try {
			const saved = await updateBook(book.id, {
				ownership: ownership as Book["ownership"],
				reading: reading as Book["reading"],
			});
			onClose();
			showSnackbar({
				message: `Status updated for “${book.title}”.`,
				actionLabel: "Undo",
				onAction: async () => {
					await updateBook(book.id, previous, saved.version);
				},
			});
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Status wasn’t saved. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<Dialog
			open
			onClose={() => {
				if (!busy) onClose();
			}}
			title={actionLabel}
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
						loadingText="Saving…"
						disabled={disabled || !changed}
					>
						Save status
					</Button>
				</>
			}
		>
			<div className={styles.bookHeader}>
				<span className={styles.bookTitle}>{book.title}</span>
				{book.author && (
					<span className={styles.bookAuthor}>{book.author}</span>
				)}
			</div>
			<p className={styles.notice}>
				Changing one status leaves the other unchanged. You can undo this update
				from the confirmation message.
			</p>
			{!online && (
				<p className={styles.notice}>
					You’re offline. Reconnect to change ownership or reading status.
				</p>
			)}
			<form id={formId} className={styles.form} onSubmit={save}>
				<RadioGroup
					legend="Ownership"
					name={`quick-ownership-${book.id}`}
					value={ownership}
					options={ownershipChoices}
					onChange={setOwnership}
					disabled={disabled}
				/>
				<RadioGroup
					legend="Reading status"
					name={`quick-reading-${book.id}`}
					value={reading}
					options={readingChoices}
					onChange={setReading}
					disabled={disabled}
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
