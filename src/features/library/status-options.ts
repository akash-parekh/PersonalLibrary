import type { RadioGroupOption } from "@/components/ui/radio-group/RadioGroup";
import { ownershipOptions, readingOptions } from "./book-model";

export const ownershipChoices: readonly RadioGroupOption[] =
	ownershipOptions.map((value) => ({
		value,
		label: value,
		description:
			value === "Owned"
				? "On your shelves."
				: value === "Want to Buy"
					? "On your wishlist."
					: "Not in your collection.",
	}));

const readingDescriptions: Record<(typeof readingOptions)[number], string> = {
	Untracked: "Not tracking this book yet.",
	"Want to Read": "On your list to read next.",
	Reading: "Currently reading.",
	Read: "Finished.",
	"On Hold": "Paused for now.",
	"Did Not Finish": "Stopped before the end.",
};

export const readingChoices: readonly RadioGroupOption[] = readingOptions.map(
	(value) => ({
		value,
		label: value,
		description: readingDescriptions[value],
	}),
);
