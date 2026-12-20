import { useState } from "react";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { useActionFocus } from "@/components/shared/use-action-focus";
import { Button } from "@/components/ui/button";
import {
	BookRow,
	EmptyState,
	PageHeader,
	SessionNotice,
} from "@/features/library/components/library-ui";
import styles from "@/features/library/components/library-ui.module.css";
import { useLibrary } from "@/features/library/library-context";
import { SeriesWishes } from "../library/collection-controls";
export default function WishlistPage() {
	const { books, collection, updateBook, saving } = useLibrary();
	const online = useOnlineStatus();
	const { requestFocus, focusTarget } = useActionFocus();
	const [priority, setPriority] = useState("");
	const [undo, setUndo] = useState<{
		id: string;
		version?: number;
		priority: string;
	} | null>(null);
	const wishes = books.filter((book) => book.ownership === "Want to Buy");
	const rank = { High: 0, Normal: 1, Low: 2 };
	const shown = wishes
		.filter((book) => !priority || book.priority === priority)
		.sort(
			(a, b) =>
				rank[a.priority] - rank[b.priority] || a.title.localeCompare(b.title),
		);
	return (
		<div className={styles.page}>
			<PageHeader title="Wishlist" add={wishes.length > 0} />
			<SessionNotice />

			{undo && (
				<div className={styles.notice} role="status">
					Marked as owned. Reading status is unchanged.{" "}
					<Button
						disabled={!online || saving}
						ref={focusTarget("undo")}
						variant="ghost"
						onClick={async () => {
							try {
								await updateBook(
									undo.id,
									{ ownership: "Want to Buy" },
									undo.version,
								);
								if (priority && priority !== undo.priority) setPriority("");
								requestFocus(undo.id);
								setUndo(null);
							} catch {
								/* Provider displays save errors. */
							}
						}}
					>
						Undo
					</Button>
				</div>
			)}
			{!wishes.length ? (
				<EmptyState title="Your wishlist is empty">
					Choose “Want to Buy” when adding or editing a book.
				</EmptyState>
			) : (
				<>
					<div className={styles.wishHeading}>
						<div>
							<h2>Books to buy</h2>
							<p className={styles.muted} role="status">
								{wishes.length} {wishes.length === 1 ? "book" : "books"} ·{" "}
								{collection?.wishes.length ?? 0}{" "}
								{(collection?.wishes.length ?? 0) === 1
									? "series wish"
									: "series wishes"}
								{priority ? ` · ${priority} priority` : ""}
								{shown.length !== wishes.length
									? ` · ${shown.length} shown`
									: ""}
							</p>
						</div>
						<label className={styles.field}>
							Purchase priority
							<select
								className={styles.control}
								value={priority}
								onChange={(event) => setPriority(event.target.value)}
							>
								<option value="">All priorities</option>
								{["High", "Normal", "Low"].map((option) => (
									<option key={option}>{option}</option>
								))}
							</select>
						</label>
					</div>
					{shown.length ? (
						shown.map((book) => (
							<BookRow book={book} key={book.id}>
								<div className={styles.actions}>
									<span className={styles.badge} data-priority={book.priority}>
										{book.priority} priority
									</span>
									<Button
										disabled={!online || saving}
										ref={focusTarget(book.id)}
										variant="secondary"
										onClick={async () => {
											try {
												const saved = await updateBook(book.id, {
													ownership: "Owned",
												});
												requestFocus("undo");
												setUndo({
													id: saved.id,
													version: saved.version,
													priority: book.priority,
												});
											} catch {
												/* Provider displays save errors. */
											}
										}}
									>
										Mark as owned
									</Button>
								</div>
							</BookRow>
						))
					) : (
						<EmptyState title="No books at this priority" action={false}>
							Choose a different priority to see your wishes.
						</EmptyState>
					)}
				</>
			)}
			<SeriesWishes />
		</div>
	);
}
