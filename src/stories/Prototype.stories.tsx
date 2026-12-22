import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { AppRoutes } from "@/app/router/app-routes";
import { resolveTheme, type Theme } from "@/app/theme/theme";
import { ThemeContext } from "@/app/theme/theme-context";
import { emptyBook } from "@/features/library/book-model";
import { useLibrary } from "@/features/library/library-context";
import { LibraryProvider } from "@/features/library/library-provider";
import preview from "../../.storybook/preview";

// Fictional fixtures stay in Storybook; production always starts empty.
function SeedExamples() {
	const seeded = useRef(false);
	const { saveBook, collection } = useLibrary();
	const { pathname } = useLocation();
	const navigate = useNavigate();
	useEffect(() => {
		if (seeded.current) return;
		seeded.current = true;
		async function seed() {
			const readingId = await saveBook({
				...emptyBook,
				title: "A fictional reading journey",
				author: "Example Author",
				genre: "Fiction",
				series: "The Fictional Chronicles",
				ownership: "Owned",
				reading: "Reading",
				totalPages: "300",
				progress: "25",
			});
			const wishlistId = await saveBook({
				...emptyBook,
				title: `A long fictional title ${"LongUnbrokenTitle".repeat(8)}`,
				author: "An author with a deliberately long fictional name",
				genre: "Fantasy",
				ownership: "Want to Buy",
				reading: "Read",
				priority: "High",
				notes: "Fictional private notes for layout verification.",
			});
			await saveBook({
				...emptyBook,
				title: "Another fictional chapter",
				ownership: "Not Owned",
				reading: "Want to Read",
				genre: "Fiction",
			});
			await collection?.addWish("Fictional Chronicles", "Normal");
			if (pathname.includes("reading-example"))
				navigate(pathname.replace("reading-example", readingId), {
					replace: true,
				});
			if (pathname.includes("wishlist-example"))
				navigate(pathname.replace("wishlist-example", wishlistId), {
					replace: true,
				});
		}
		void seed();
	}, [saveBook, collection, pathname, navigate]);
	return null;
}

function Prototype({
	route,
	populated,
	textScale,
	initialTheme,
}: {
	route: string;
	populated: boolean;
	textScale: number;
	initialTheme: Theme;
}) {
	const [theme, setTheme] = useState(initialTheme);
	useLayoutEffect(() => {
		const root = document.documentElement;
		const previousTheme = root.getAttribute("data-theme");
		const previousSize = root.style.fontSize;
		root.style.fontSize = `${textScale}%`;
		if (theme === "system") root.removeAttribute("data-theme");
		else root.dataset.theme = theme;
		return () => {
			root.style.fontSize = previousSize;
			if (previousTheme === null) root.removeAttribute("data-theme");
			else root.setAttribute("data-theme", previousTheme);
		};
	}, [theme, textScale]);
	return (
		<ThemeContext
			value={{ theme, resolvedTheme: resolveTheme(theme), setTheme }}
		>
			<MemoryRouter initialEntries={[route]}>
				<LibraryProvider>
					{populated && <SeedExamples />}
					<AppRoutes />
				</LibraryProvider>
			</MemoryRouter>
		</ThemeContext>
	);
}

const meta = preview.meta({
	title: "Verification/Full prototype",
	component: Prototype,
	parameters: { layout: "fullscreen" },
	args: {
		route: "/",
		populated: false,
		textScale: 100,
		initialTheme: "system",
	},
	argTypes: { textScale: { control: { type: "select" }, options: [100, 200] } },
	render: (args, context) => (
		<Prototype
			key={`${context.id}-${context.globals.theme}-${args.route}-${args.populated}`}
			{...args}
			initialTheme={context.globals.theme as Theme}
		/>
	),
});
export const EmptyHome = meta.story({});
export const EmptyLibrary = meta.story({ args: { route: "/library" } });
export const EmptyWishlist = meta.story({ args: { route: "/wishlist" } });
export const PopulatedHome = meta.story({ args: { populated: true } });
export const PopulatedLibrary = meta.story({
	args: { route: "/library", populated: true },
});
export const PopulatedWishlist = meta.story({
	args: { route: "/wishlist", populated: true },
});
export const PopulatedSeriesWishes = meta.story({
	args: { route: "/wishlist?view=series", populated: true },
});
export const Details = meta.story({
	args: { route: "/library/wishlist-example", populated: true },
});
export const Edit = meta.story({
	args: { route: "/library/reading-example/edit", populated: true },
});
export const Add = meta.story({ args: { route: "/library/new" } });
export const Discover = meta.story({ args: { route: "/discover" } });
export const Settings = meta.story({ args: { route: "/settings" } });
export const MissingBook = meta.story({ args: { route: "/library/missing" } });
export const MissingEdit = meta.story({
	args: { route: "/library/missing/edit" },
});
export const NotFound = meta.story({ args: { route: "/missing-page" } });
