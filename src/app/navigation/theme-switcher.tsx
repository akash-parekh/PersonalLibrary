import { Monitor, Moon, Sun } from "lucide-react";
import type { Theme } from "@/app/theme/theme";
import { useTheme } from "@/app/theme/theme-context";

import styles from "./theme-switcher.module.css";

const themeOptions = [
	{
		value: "light",
		label: "Light Theme",
		icon: Sun,
	},
	{
		value: "dark",
		label: "Dark Theme",
		icon: Moon,
	},
	{
		value: "system",
		label: "Sysmte Theme",
		icon: Monitor,
	},
] as const;

const ThemeSwitcher = () => {
	const { theme, setTheme } = useTheme();
	return (
		<div className={styles.switcher} role="group" aria-label="Colour Theme">
			{themeOptions.map(({ value, label, icon: Icon }) => (
				<button
					key={value}
					type="button"
					className={styles.option}
					aria-label={label}
					aria-pressed={theme === value}
					title={label}
					onClick={() => setTheme(value satisfies Theme)}
				>
					<Icon aria-hidden="true" />
				</button>
			))}
		</div>
	);
};

export default ThemeSwitcher;
