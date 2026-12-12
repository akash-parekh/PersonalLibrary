import { Outlet } from "react-router";
import DesktopSidebar from "@/app/navigation/desktop-sidebar";
import styles from "./app-shell.module.css";

export function AppShell() {
	return (
		<div className={styles.shell}>
			<aside className={styles.sidebar}>
				<DesktopSidebar />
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
