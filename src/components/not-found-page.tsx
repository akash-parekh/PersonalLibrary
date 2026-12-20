import { BookOpen } from "lucide-react";
import { Link } from "react-router";
import styles from "@/features/library/components/library-ui.module.css";

export default function NotFoundPage({ book = false }: { book?: boolean }) {
	return (
		<div className={styles.page}>
			<section className={styles.empty}>
				<BookOpen aria-hidden="true" />
				<h1>{book ? "Book not found" : "Page not found"}</h1>
				<p className={styles.muted}>
					{book
						? "This book isn’t available in your library."
						: "This link doesn’t lead to a Folio page."}
				</p>
				<Link className={styles.actionLink} to={book ? "/library" : "/"}>
					{book ? "Back to library" : "Back to Home"}
				</Link>
			</section>
		</div>
	);
}
