import { Archive, ListPlus } from "lucide-react";
import preview from "../../../../.storybook/preview";
import { OverflowMenu } from "./OverflowMenu";

const meta = preview.meta({
	title: "UI/Overflow menu",
	component: OverflowMenu,
	args: {
		label: "More actions for The Quiet Forest",
		items: [
			{
				label: "Log status…",
				icon: <ListPlus aria-hidden="true" />,
				onSelect: () => undefined,
			},
			{
				label: "Archive book…",
				icon: <Archive aria-hidden="true" />,
				tone: "danger",
				onSelect: () => undefined,
			},
		],
	},
});

export const Default = meta.story({});
export const TopPlacement = meta.story({
	args: { placement: "top" },
});
export const WithDisabledItem = meta.story({
	args: {
		items: [
			{
				label: "Archive book…",
				icon: <Archive aria-hidden="true" />,
				tone: "danger",
				disabled: true,
				onSelect: () => undefined,
			},
		],
	},
});
