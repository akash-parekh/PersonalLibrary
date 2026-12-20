import { ChevronRight, Plus, UserRound } from "lucide-react";
import { Link, NavLink } from "react-router";
import {
	primaryNavigationItems,
	settingsNavigationItem,
} from "@/app/navigation/navigation-items";
import { useAuth } from "@/features/auth/auth-context";
import styles from "./desktop-sidebar.module.css";
import { FolioBrand } from "./folio-brand";
import ThemeSwitcher from "./theme-switcher";

const DesktopSidebar = () => {
	const auth = useAuth();
	const SettingsIcon = settingsNavigationItem.icon;
	return (
		<div className={styles.sidebar}>
			<FolioBrand />
			<Link to="/discover" className={styles.addBook} aria-label="Add book">
				<Plus aria-hidden="true" />
				<span>Add book</span>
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
			<div className={styles.landscape}>
				<Link to="/settings" className={styles.account}>
					<span className={styles.avatar} aria-hidden="true">
						{auth?.email ? auth.email.slice(0, 1).toUpperCase() : <UserRound />}
					</span>
					<span>My account</span>
					<ChevronRight aria-hidden="true" />
				</Link>
			</div>
		</div>
	);
};

export default DesktopSidebar;
