import { useState } from "react";
import preview from "../../../../.storybook/preview";
import { RadioGroup } from "./RadioGroup";

const meta = preview.meta({
	title: "UI/Radio group",
	component: RadioGroup,
});

function OwnershipExample() {
	const [value, setValue] = useState("Owned");
	return (
		<RadioGroup
			legend="Ownership"
			name="ownership-example"
			value={value}
			onChange={setValue}
			options={[
				{
					value: "Owned",
					label: "Owned",
					description: "On your shelves.",
				},
				{
					value: "Want to Buy",
					label: "Want to Buy",
					description: "On your wishlist.",
				},
				{
					value: "Not Owned",
					label: "Not Owned",
					description: "Not in your collection.",
				},
			]}
		/>
	);
}

export const Default = meta.story({
	render: () => <OwnershipExample />,
});

export const Disabled = meta.story({
	render: () => (
		<RadioGroup
			legend="Reading status"
			name="reading-example"
			value="Reading"
			onChange={() => undefined}
			disabled
			options={[
				{ value: "Untracked", label: "Untracked" },
				{ value: "Reading", label: "Reading" },
				{ value: "Read", label: "Read" },
			]}
		/>
	),
});
