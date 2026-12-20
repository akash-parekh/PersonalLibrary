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
	const root = document.documentElement;
	if (root.dataset.theme === theme) return;
	// Apply both sides of each contrast pair in the same frame. Hover
	// transitions resume once the browser has resolved the new palette.
	root.setAttribute("data-switching-theme", "");
	root.dataset.theme = theme;
	void root.offsetWidth;
	root.removeAttribute("data-switching-theme");
}

export function storeTheme(theme: Theme): void {
	try {
		localStorage.setItem(THEME_STORAGE_KEY, theme);
	} catch {
		// Theme selection remains available for the current session.
	}
}
