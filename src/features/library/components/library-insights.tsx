import { ReadingGoal } from "@/features/goals/reading-goal";
import { useLibrary } from "../library-context";
import styles from "./library-ui.module.css";

export function LibraryInsights() {
	const { books } = useLibrary();
	const counts = [
		["Total books", books.length],
		["Owned", books.filter((book) => book.ownership === "Owned").length],
		["Reading", books.filter((book) => book.reading === "Reading").length],
		["Read", books.filter((book) => book.reading === "Read").length],
		[
			"Wishlist books",
			books.filter((book) => book.ownership === "Want to Buy").length,
		],
	] as const;

	return (
		<aside aria-label="Library insights" className={styles.insightsStack}>
			<ReadingGoal />
			<section className={styles.panel}>
				<h2>Library insights</h2>
				<dl className={styles.insightCounts}>
					{counts.map(([label, count]) => (
						<div key={label}>
							<dt>{label}</dt>
							<dd>{count}</dd>
						</div>
					))}
				</dl>
			</section>
		</aside>
	);
}
