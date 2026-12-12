import { NavLink } from "react-router";

import { navigationItems } from "@/app/navigation/navigation-items";

import styles from "./mobile-navigation.module.css";

const MobileNavigation = () => {
	return (
		<nav className={styles.navigation} aria-label="Primary navigation">
			{navigationItems.map(({ label, to, icon: Icon, end }) => (
				<NavLink key={to} to={to} end={end} className={styles.navLink}>
					<span className={styles.iconContainer}>
						<Icon aria-hidden="true" />
					</span>
					<span className={styles.label}>{label}</span>
				</NavLink>
			))}
		</nav>
	);
};

export default MobileNavigation;
