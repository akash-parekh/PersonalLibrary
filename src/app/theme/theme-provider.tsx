import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import {
	applyTheme,
	getStoredTheme,
	resolveTheme,
	SYSTEM_THEME_QUERY,
	storeTheme,
	type Theme,
} from "./theme";
import { ThemeContext } from "./theme-context";

type ThemeProviderProps = {
	children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
	const [theme, setTheme] = useState<Theme>(getStoredTheme);

	const [systemTheme, setSystemTheme] = useState(() => resolveTheme("system"));

	const resolvedTheme = theme == "system" ? systemTheme : theme;

	useEffect(() => {
		applyTheme(resolvedTheme);
	}, [resolvedTheme]);

	useEffect(() => {
		storeTheme(theme);
	}, [theme]);

	useEffect(() => {
		const mediaQuery = window.matchMedia(SYSTEM_THEME_QUERY);

		const handleChange = (event: MediaQueryListEvent) => {
			setSystemTheme(event.matches ? "dark" : "light");
		};

		mediaQuery.addEventListener("change", handleChange);

		return () => {
			mediaQuery.removeEventListener("change", handleChange);
		};
	}, []);

	return (
		<ThemeContext
			value={{
				theme,
				resolvedTheme,
				setTheme,
			}}
		>
			{children}
		</ThemeContext>
	);
}
