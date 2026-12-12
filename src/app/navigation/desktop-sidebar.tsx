import { BookOpen } from "lucide-react";
import { Link, NavLink } from "react-router";
import {
	primaryNavigationItems,
	settingsNavigationItem,
} from "@/app/navigation/navigation-items";
import styles from "./desktop-sidebar.module.css";
import ThemeSwitcher from "./theme-switcher";

const DesktopSidebar = () => {
	const SettingsIcon = settingsNavigationItem.icon;
	return (
		<div className={styles.sidebar}>
			<Link to="/" className={styles.brand}>
				<BookOpen className={styles.brandIcon} aria-hidden="true" />

				<div className={styles.brandText}>
					<span className={styles.brandName}>Folio</span>
					<span className={styles.brandSubtitle}>My Personal Library</span>
				</div>
			</Link>

			<nav className={styles.navigation} aria-label="Primary navigation">
				{primaryNavigationItems.map(({ label, to, icon: Icon, end }) => (
					<NavLink key={to} to={to} end={end} className={styles.navLink}>
						<Icon aria-hidden="true" />
						<span>{label}</span>
					</NavLink>
				))}
			</nav>
			<div className={styles.footer}>
				<nav aria-label="Settings navigation">
					<NavLink to={settingsNavigationItem.to} className={styles.navLink}>
						<SettingsIcon aria-hidden="true" />
						<span>{settingsNavigationItem.label}</span>
					</NavLink>
				</nav>
				<ThemeSwitcher />
			</div>
		</div>
	);
};

export default DesktopSidebar;
