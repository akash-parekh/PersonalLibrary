import { Outlet } from "react-router";
import styles from "./app-shell.module.css";

export function AppShell() {
	return (
		<div className={styles.shell}>
			<aside className={styles.sidebar}>
				<p>Folio</p>
				<p>Desktop navigation</p>
			</aside>

			<main id="main-content" className={styles.main}>
				<Outlet />
			</main>

			<div className={styles.bottomNavigation}>
				<p>Mobile navigation</p>
			</div>
		</div>
	);
}
