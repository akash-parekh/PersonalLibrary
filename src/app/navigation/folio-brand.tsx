import { LibraryBig } from "lucide-react";
import { Link } from "react-router";
import styles from "./desktop-sidebar.module.css";

export function FolioBrand() {
	return (
		<Link to="/" className={styles.brand} aria-label="Folio home">
			<span className={styles.brandIcon}>
				<LibraryBig aria-hidden="true" />
			</span>
			<span className={styles.brandName}>Folio.</span>
		</Link>
	);
}
