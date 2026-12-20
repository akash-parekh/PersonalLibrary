import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { useActionFocus } from "@/components/shared/use-action-focus";
import { Button } from "@/components/ui/button";
import {
	BookGallery,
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
	const [params, setParams] = useSearchParams();
	const section = params.get("view");
	function setSection(view: string) {
		setParams({ view }, { replace: true });
	}
	const seriesCount = collection?.wishes.length ?? 0;
	const series = section
		? section === "series"
		: !undo && !wishes.length && seriesCount > 0;
	const rank = { High: 0, Normal: 1, Low: 2 };
	const shown = wishes
		.filter((book) => !priority || book.priority === priority)
		.sort(
			(a, b) =>
				rank[a.priority] - rank[b.priority] || a.title.localeCompare(b.title),
		);
	return (
		<div className={styles.page}>
			<PageHeader scenic title="Wishlist" add={!series && wishes.length > 0} />
			<SessionNotice />
			{collection && (
				<div className={styles.actions} role="group" aria-label="Wishlist view">
					<Button
						variant={series ? "secondary" : "primary"}
						aria-pressed={!series}
						onClick={() => setSection("books")}
					>
						Books ({wishes.length})
					</Button>
					<Button
						variant={series ? "primary" : "secondary"}
						aria-pressed={series}
						onClick={() => setSection("series")}
					>
						Series ({seriesCount})
					</Button>
				</div>
			)}
			{series ? (
				<SeriesWishes />
			) : (
				<>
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
						<EmptyState
							title={
								collection?.wishes.length
									? "No individual books yet"
									: "Your wishlist is empty"
							}
						>
							Save an edition in Discover or choose “Want to Buy” when editing a
							book. <Link to="/discover">Browse books</Link>
						</EmptyState>
					) : (
						<>
							<div className={styles.wishHeading}>
								<div>
									<h2>Books to buy</h2>
									<p className={styles.muted} role="status">
										Highest priority first{" "}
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
								<BookGallery
									books={shown}
									renderWishlistAction={(book) => (
										<Button
											disabled={!online || saving}
											ref={focusTarget(book.id)}
											variant="secondary"
											onClick={async () => {
												try {
													const saved = await updateBook(
														book.id,
														{
															ownership: "Owned",
														},
														book.version,
													);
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
									)}
								/>
							) : (
								<EmptyState title="No books at this priority" action={false}>
									Choose a different priority to see your wishes.
								</EmptyState>
							)}
						</>
					)}
				</>
			)}
		</div>
	);
}
