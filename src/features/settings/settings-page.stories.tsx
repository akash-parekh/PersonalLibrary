import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { MemoryRouter } from "react-router";
import { SYSTEM_THEME_QUERY, type Theme } from "@/app/theme/theme";
import { ThemeContext } from "@/app/theme/theme-context";
import { LibraryProvider } from "@/features/library/library-provider";
import preview from "../../../.storybook/preview";
import SettingsPage from "./settings-page";

function subscribeSystem(notify: () => void) {
	const query = matchMedia(SYSTEM_THEME_QUERY);
	query.addEventListener("change", notify);
	return () => query.removeEventListener("change", notify);
}
function SettingsPreview({ initialTheme }: { initialTheme: Theme }) {
	const [theme, setTheme] = useState(initialTheme);
	const systemDark = useSyncExternalStore(
		subscribeSystem,
		() => matchMedia(SYSTEM_THEME_QUERY).matches,
		() => false,
	);
	const resolvedTheme =
		theme === "system" ? (systemDark ? "dark" : "light") : theme;
	useLayoutEffect(() => {
		const root = document.documentElement;
		const previous = root.getAttribute("data-theme");
		if (theme === "system") root.removeAttribute("data-theme");
		else root.setAttribute("data-theme", theme);
		return () => {
			if (previous === null) root.removeAttribute("data-theme");
			else root.setAttribute("data-theme", previous);
		};
	}, [theme]);
	return (
		<MemoryRouter>
			<ThemeContext value={{ theme, resolvedTheme, setTheme }}>
				<LibraryProvider>
					<SettingsPage />
				</LibraryProvider>
			</ThemeContext>
		</MemoryRouter>
	);
}
const meta = preview.meta({
	title: "Pages/Settings",
	parameters: { layout: "padded" },
});
export const Overview = meta.story({
	render: (_, context) => (
		<SettingsPreview
			key={context.globals.theme}
			initialTheme={context.globals.theme as Theme}
		/>
	),
});
