import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { useSnackbar } from "@/components/ui/snackbar/snackbar-context";
import { priorityOptions } from "@/features/library/book-model";
import {
	BookGallery,
	EmptyState,
	SessionNotice,
} from "@/features/library/components/library-ui";
import styles from "@/features/library/components/library-ui.module.css";
import { useLibrary } from "@/features/library/library-context";
import {
	seriesProgress,
	seriesStatusDetail,
	seriesStatusLabel,
} from "./series-model";

export default function SeriesDetailsPage() {
	const { wishId } = useParams();
	const { books, collection, saving } = useLibrary();
	const online = useOnlineStatus();
	const navigate = useNavigate();
	const { showSnackbar } = useSnackbar();
	const [removeOpen, setRemoveOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");
	const wish = collection?.wishes.find((item) => item.id === wishId);
	const backToSeries = (
		<Link className={styles.actionLink} to="/wishlist?view=series">
			Back to series wishes
		</Link>
	);
	if (!collection || !wish)
		return (
			<div className={styles.page}>
				<EmptyState title="Series wish not found" actions={backToSeries}>
					This series isn’t on your wishlist. It may have been removed or
					imported into another account.
				</EmptyState>
			</div>
		);
	const progress = seriesProgress(books, wish.title);
	const disabled = !online || Boolean(saving) || busy;
	const statusLabel = seriesStatusLabel(progress);
	const addBookPath = "/library/new?series=" + encodeURIComponent(wish.title);
	const discoverPath = "/discover?q=" + encodeURIComponent(wish.title);

	async function changePriority(priority: string) {
		if (!collection || !wish || disabled) return;
		setError("");
		setMessage("");
		try {
			await collection.changeWish(wish, priority);
			setMessage("Priority updated.");
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Could not update the series priority. Try again.",
			);
		}
	}

	async function removeSeries() {
		if (!collection || !wish || disabled) return;
		setBusy(true);
		setError("");
		setMessage("");
		try {
			await collection.changeWish(wish);
			const title = wish.title;
			setRemoveOpen(false);
			showSnackbar({
				message: `“${title}” removed from series wishes.`,
			});
			navigate("/wishlist?view=series");
		} catch (caught) {
			setRemoveOpen(false);
			setError(
				caught instanceof Error
					? caught.message
					: "Could not remove the series wish. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className={styles.page}>
			<Link className={styles.addLink} to="/wishlist?view=series">
				← Back to series wishes
			</Link>
			<header className={styles.header}>
				<div>
					<h1>{wish.title}</h1>
					<p className={styles.muted}>Series wishlist</p>
				</div>
				<div className={styles.actions + " " + styles.headerActions}>
					<Link className={styles.actionLink} to={addBookPath}>
						Add a book
					</Link>
					<Link
						className={styles.actionLink + " " + styles.secondaryLink}
						to={discoverPath}
					>
						Find editions
					</Link>
				</div>
			</header>
			<SessionNotice />
			<section
				className={styles.panel}
				aria-labelledby="series-progress-heading"
			>
				<div className={styles.wishHeading}>
					<div>
						<h2 id="series-progress-heading">Series progress</h2>
						<p className={styles.muted}>{seriesStatusDetail(progress)}</p>
					</div>
					<span
						className={styles.badge + " " + styles.seriesStatusBadge}
						data-status={progress.status}
					>
						{statusLabel}
					</span>
				</div>
				{progress.total > 0 && (
					<progress
						className={styles.progressBarLarge}
						aria-label={`Books read in ${wish.title}`}
						max={progress.total}
						value={progress.read}
					/>
				)}
				<div className={styles.stats}>
					<span>
						{progress.total} {progress.total === 1 ? "book" : "books"} in series
					</span>
					<span>{progress.owned} owned</span>
					<span>{progress.read} read</span>
					{progress.wishlist > 0 && (
						<span>{progress.wishlist} on wishlist</span>
					)}
				</div>
				<div className={styles.actions}>
					<label className={styles.field}>
						Purchase priority
						<select
							className={styles.control}
							aria-label={`Priority for ${wish.title}`}
							value={wish.priority}
							disabled={disabled}
							onChange={(event) => void changePriority(event.target.value)}
						>
							{priorityOptions.map((option) => (
								<option key={option}>{option}</option>
							))}
						</select>
					</label>
					<Button
						variant="secondary"
						disabled={disabled}
						onClick={() => setRemoveOpen(true)}
					>
						Remove series
					</Button>
				</div>
				{error && (
					<div role="alert">
						<FieldError>{error}</FieldError>
					</div>
				)}
				<p role="status">{message}</p>
			</section>
			<section
				className={styles.section}
				aria-labelledby="series-books-heading"
			>
				<div className={styles.wishHeading}>
					<div>
						<h2 id="series-books-heading">Books in this series</h2>
						<p className={styles.muted}>
							Books count toward this series when their Series field matches “
							{wish.title}”.
						</p>
					</div>
				</div>
				{progress.books.length > 0 ? (
					<BookGallery books={progress.books} list />
				) : (
					<EmptyState
						title="No books added yet"
						actions={
							<Link className={styles.actionLink} to={addBookPath}>
								Add a book
							</Link>
						}
					>
						Add a book with the series name “{wish.title}”, or find an edition
						in Discover. Its reading status will update this series
						automatically.
					</EmptyState>
				)}
			</section>
			{removeOpen && (
				<ConfirmDialog
					open
					title="Remove this series wish?"
					description={`Remove “${wish.title}” from series wishes? Your books stay in your library.`}
					confirmLabel="Remove series"
					tone="danger"
					loading={busy}
					loadingText="Removing…"
					onCancel={() => setRemoveOpen(false)}
					onConfirm={() => void removeSeries()}
				/>
			)}
		</div>
	);
}
