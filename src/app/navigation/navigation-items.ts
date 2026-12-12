import {
	Bookmark,
	Compass,
	House,
	LibraryBig,
	type LucideIcon,
	Settings,
} from "lucide-react";

type NavigationItem = {
	label: string;
	to: string;
	icon: LucideIcon;
	end?: boolean;
};

export const primaryNavigationItems: NavigationItem[] = [
	{
		label: "Home",
		to: "/",
		icon: House,
		end: true,
	},
	{
		label: "Library",
		to: "/library",
		icon: LibraryBig,
	},
	{
		label: "Discover",
		to: "/discover",
		icon: Compass,
	},
	{
		label: "Wishlist",
		to: "/wishlist",
		icon: Bookmark,
	},
];

export const settingsNavigationItem: NavigationItem = {
	label: "Settings",
	to: "/settings",
	icon: Settings,
};

export const navigationItems = [
	...primaryNavigationItems,
	settingsNavigationItem,
];
