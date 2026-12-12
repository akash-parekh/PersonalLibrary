import { Outlet } from "react-router";
import DesktopSidebar from "@/app/navigation/desktop-sidebar";
import MobileNavigation from "@/app/navigation/mobile-navigation";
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
				<MobileNavigation />
			</div>
		</div>
	);
}
