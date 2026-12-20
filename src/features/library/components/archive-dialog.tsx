import { Archive as ArchiveIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog/Dialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { OverflowMenu } from "@/components/ui/overflow-menu/OverflowMenu";
import { useSnackbar } from "@/components/ui/snackbar/snackbar-context";
import type { Book } from "../book-model";
import { useLibrary } from "../library-context";
import styles from "./book-dialogs.module.css";

export function ArchiveBookAction({
	book,
	placement = "bottom",
	navigateToLibrary = false,
}: {
	book: Book;
	placement?: "bottom" | "top";
	/** Navigate back to the library after archiving from a details page. */
	navigateToLibrary?: boolean;
}) {
	const { collection, drafts, saving } = useLibrary();
	const online = useOnlineStatus();
	const navigate = useNavigate();
	const { showSnackbar } = useSnackbar();
	const [open, setOpen] = useState(false);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);

	if (!collection) return null;

	const disabled = !online || Boolean(saving) || busy;

	function requestArchive() {
		if (drafts[book.id]) {
			showSnackbar({
				message: "Save or discard the open edit draft before archiving.",
			});
			return;
		}
		setError("");
		setOpen(true);
	}

	async function archive() {
		if (!collection || disabled) return;
		setBusy(true);
		setError("");
		try {
			await collection.archive(book, false);
			setOpen(false);
			showSnackbar({
				message: `“${book.title}” archived.`,
				actionLabel: "Undo",
				onAction: async () => {
					await collection.archive(book, true);
				},
			});
			if (navigateToLibrary) navigate("/library");
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Could not archive the book. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<>
			<OverflowMenu
				label={`More actions for ${book.title}`}
				placement={placement}
				items={[
					{
						label: "Archive book…",
						icon: <ArchiveIcon aria-hidden="true" />,
						tone: "danger",
						disabled: disabled,
						onSelect: requestArchive,
					},
				]}
			/>
			<Dialog
				open={open}
				onClose={() => {
					if (!busy) setOpen(false);
				}}
				title="Archive this book?"
				size="sm"
				dismissible={!busy}
				footer={
					<>
						<Button
							variant="secondary"
							disabled={busy}
							onClick={() => setOpen(false)}
						>
							Cancel
						</Button>
						<Button
							variant="destructive"
							loading={busy}
							loadingText="Archiving…"
							disabled={disabled}
							onClick={() => void archive()}
						>
							Archive book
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
					This hides “{book.title}” from your shelves, Home, Wishlist and
					search. Its notes, rating and reading history are kept. Restore it any
					time from Settings → Archived books.
				</p>
				{!online && (
					<p className={styles.notice}>
						You’re offline. Reconnect to archive this book.
					</p>
				)}
				{error && (
					<div role="alert">
						<FieldError>{error}</FieldError>
					</div>
				)}
			</Dialog>
		</>
	);
}
