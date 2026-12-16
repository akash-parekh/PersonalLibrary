import { type ReactNode, useLayoutEffect } from "react";

type ThemeDecoratorProps = {
	theme: "light" | "dark" | "system";
	children: ReactNode;
};

export const ThemeDecorator = ({ theme, children }: ThemeDecoratorProps) => {
	useLayoutEffect(() => {
		const root = document.documentElement;

		if (theme === "system") {
			root.removeAttribute("data-theme");
		} else {
			root.setAttribute("data-theme", theme);
		}
	}, [theme]);
	return <div>{children}</div>;
};
