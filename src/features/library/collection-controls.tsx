import { useRef, useState } from "react";
import { Link } from "react-router";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { useSnackbar } from "@/components/ui/snackbar/snackbar-context";
import {
	seriesKey,
	seriesProgress,
	seriesStatusDetail,
	seriesStatusLabel,
} from "../wishlist/series-model";
import { type Book, priorityOptions } from "./book-model";
import { BookFace, BookGrid } from "./components/library-ui";
import styles from "./components/library-ui.module.css";
import { useLibrary } from "./library-context";

function useChanges() {
	const { saving, collection } = useLibrary();
	const online = useOnlineStatus();
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");
	async function run(action: () => Promise<void>, success: string) {
		setError("");
		setMessage("");
		try {
			await action();
			setMessage(success);
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Could not save the change. Please try again.",
			);
		}
	}
	return {
		run,
		collection,
		disabled: saving || !online,
		notice: (
			<>
				{error && (
					<div role="alert">
						<FieldError>{error}</FieldError>
					</div>
				)}
				<p role="status">{message}</p>
			</>
		),
	};
}

export function Archive() {
	const { collection, saving } = useLibrary();
	const online = useOnlineStatus();
	const { showSnackbar } = useSnackbar();
	const [confirmBook, setConfirmBook] = useState<Book | null>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");
	if (!collection) return null;
	const disabled = !online || Boolean(saving) || busy;

	async function restore(book: Book) {
		if (!collection || disabled) return;
		setBusy(true);
		setError("");
		setMessage("");
		try {
			await collection.archive(book, true);
			setConfirmBook(null);
			setMessage(`“${book.title}” restored.`);
			showSnackbar({
				message: `“${book.title}” restored to your library.`,
				actionLabel: "Undo",
				onAction: async () => {
					await collection.archive(book, false);
				},
			});
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Could not restore the book. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className={styles.panel} aria-labelledby="archive-heading">
			<h2 id="archive-heading">
				Archived books ({collection.archived.length})
			</h2>
			{error && (
				<div role="alert">
					<FieldError>{error}</FieldError>
				</div>
			)}
			<p role="status">{message}</p>
			{collection.archived.length === 0 ? (
				<p>
					Archive a book from its details page to keep it off your shelves.
					Archived books keep their notes, rating and reading history.
				</p>
			) : (
				collection.archived.map((book) => (
					<div key={book.id} className={styles.actions}>
						<span>
							{book.title}
							{book.author && " · " + book.author}
						</span>
						<Button
							variant="secondary"
							disabled={disabled}
							aria-label={"Restore " + book.title}
							onClick={() => setConfirmBook(book)}
						>
							Restore
						</Button>
					</div>
				))
			)}
			{confirmBook && (
				<ConfirmDialog
					open
					title="Restore this book?"
					description={`“${confirmBook.title}” will return to your library shelves with its notes, rating and reading history.`}
					confirmLabel="Restore book"
					loading={busy}
					loadingText="Restoring…"
					onCancel={() => setConfirmBook(null)}
					onConfirm={() => {
						if (confirmBook) void restore(confirmBook);
					}}
				/>
			)}
		</section>
	);
}

export function SeriesWishes() {
	const { books } = useLibrary();
	const [adding, setAdding] = useState(false);
	const toggle = useRef<HTMLButtonElement>(null);

	const { collection, disabled, notice, run } = useChanges();
	const [removeTarget, setRemoveTarget] = useState<{
		id: string;
		title: string;
	} | null>(null);
	if (!collection) return null;
	const options = priorityOptions.map((p) => <option key={p}>{p}</option>);
	return (
		<section className={styles.section}>
			<div className={styles.wishHeading}>
				<h2>Saved series</h2>
				<Button
					ref={toggle}
					variant="secondary"
					disabled={disabled}
					aria-expanded={adding}
					onClick={() => setAdding(!adding)}
				>
					{adding ? "Cancel" : "Add series"}
				</Button>
			</div>
			{!collection.wishes.length && !adding && (
				<p className={styles.muted}>
					Save a whole series here or from Discover. You can add individual
					books later.
				</p>
			)}
			{adding && (
				<form
					className={styles.section}
					onSubmit={(e) => {
						e.preventDefault();
						const form = e.currentTarget;
						const data = new FormData(form);
						void run(async () => {
							const title = String(data.get("title")).trim();
							if (!title) throw new Error("Enter a series title.");
							if (
								collection.wishes.some(
									(wish) => seriesKey(wish.title) === seriesKey(title),
								)
							)
								throw new Error("This series is already on your wishlist.");
							await collection.addWish(title, String(data.get("priority")));
							setAdding(false);
							toggle.current?.focus();
						}, "Series added.");
					}}
				>
					<div className={styles.fields}>
						<label className={styles.field}>
							Series title
							<input
								className={styles.control}
								name="title"
								required
								maxLength={200}
								disabled={disabled}
							/>
						</label>
						<label className={styles.field}>
							Series priority
							<select
								name="priority"
								className={styles.control}
								defaultValue="Normal"
								disabled={disabled}
							>
								{options}
							</select>
						</label>
					</div>
					<div className={styles.actions}>
						<Button type="submit" disabled={disabled}>
							Save series
						</Button>
					</div>
				</form>
			)}
			{notice}
			{collection.wishes.length > 0 && (
				<BookGrid>
					{[...collection.wishes]
						.sort(
							(a, b) =>
								priorityOptions.findIndex((p) => p === a.priority) -
									priorityOptions.findIndex((p) => p === b.priority) ||
								a.title.localeCompare(b.title),
						)
						.map((wish) => {
							const progress = seriesProgress(books, wish.title);
							const coverBook =
								progress.books.find((book) => book.cover) ?? progress.books[0];
							const author =
								progress.books.find((book) => book.author)?.author ?? "";
							return (
								<article className={styles.cardShell} key={wish.id}>
									<Link
										className={styles.card + " " + styles.seriesCard}
										to={"/wishlist/series/" + wish.id}
										aria-label={"Open " + wish.title + " series details"}
									>
										<BookFace
											book={{
												title: wish.title,
												author,
												cover: coverBook?.cover,
											}}
										/>
									</Link>
									<div
										className={styles.seriesStatus}
										data-status={progress.status}
									>
										<strong>{seriesStatusLabel(progress)}</strong>
										<span>{seriesStatusDetail(progress)}</span>
										{progress.total > 0 && (
											<progress
												aria-label={"Reading progress for " + wish.title}
												max={progress.total}
												value={progress.read}
											/>
										)}
									</div>
									<div className={styles.shelfActions}>
										<Link
											className={
												styles.actionLink +
												" " +
												styles.secondaryLink +
												" " +
												styles.seriesAction
											}
											to={"/wishlist/series/" + wish.id}
											aria-label={"View series " + wish.title}
										>
											View series
										</Link>
										<label className={styles.field}>
											Priority
											<select
												className={styles.control}
												aria-label={"Priority for " + wish.title}
												disabled={disabled}
												value={wish.priority}
												onChange={(e) =>
													run(
														() => collection.changeWish(wish, e.target.value),
														"Priority updated.",
													)
												}
											>
												{options}
											</select>
										</label>
										<Button
											variant="ghost"
											disabled={disabled}
											aria-label={"Remove " + wish.title}
											onClick={() =>
												setRemoveTarget({ id: wish.id, title: wish.title })
											}
										>
											Remove
										</Button>
									</div>
								</article>
							);
						})}
				</BookGrid>
			)}
			{removeTarget && (
				<ConfirmDialog
					open
					title="Remove this series wish?"
					description={`Remove “${removeTarget.title}” from series wishes? Your books stay in your library.`}
					confirmLabel="Remove series"
					tone="danger"
					onCancel={() => setRemoveTarget(null)}
					onConfirm={() => {
						const target = removeTarget;
						setRemoveTarget(null);
						const wish = collection.wishes.find((w) => w.id === target.id);
						if (wish)
							void run(() => collection.changeWish(wish), "Series removed.");
					}}
				/>
			)}
		</section>
	);
}
