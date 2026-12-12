export type Theme = "light" | "dark" | "system";

export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "folio-theme";

export const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

export function getStoredTheme(): Theme {
	try {
		const theme = localStorage.getItem(THEME_STORAGE_KEY);

		if (theme === "light" || theme === "dark" || theme === "system") {
			return theme;
		}
	} catch {
		// Storage may be unavailable.
	}
	return "system";
}

export function resolveTheme(theme: Theme): ResolvedTheme {
	if (theme !== "system") {
		return theme;
	}
	return window.matchMedia(SYSTEM_THEME_QUERY).matches ? "dark" : "light";
}

export function applyTheme(theme: ResolvedTheme): void {
	document.documentElement.dataset.theme = theme;
}

export function storeTheme(theme: Theme): void {
	try {
		localStorage.setItem(THEME_STORAGE_KEY, theme);
	} catch {
		// Theme selection remains available for the current session.
	}
}
