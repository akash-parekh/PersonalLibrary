import { Plus } from "lucide-react";
import { useState } from "react";
import preview from "../../../../.storybook/preview";
import { IconButton } from "./IconButton";

const meta = preview.meta({
	title: "UI/IconButton",
	component: IconButton,
	tags: ["autodocs"],
	args: { icon: <Plus />, "aria-label": "Add book" },
	argTypes: {
		icon: { control: false },
		variant: {
			control: "select",
			options: ["primary", "secondary", "outline", "ghost", "destructive"],
		},
		size: { control: "select", options: ["sm", "md", "lg"] },
	},
	parameters: { layout: "padded" },
});

export const Default = meta.story({});
export const Primary = meta.story({ args: { variant: "primary" } });
export const Disabled = meta.story({ args: { disabled: true } });
export const Loading = meta.story({ args: { loading: true } });
export const Sizes = meta.story({
	render: () => (
		<div style={{ display: "flex", gap: 16 }}>
			{(["sm", "md", "lg"] as const).map((size) => (
				<IconButton
					key={size}
					size={size}
					icon={<Plus />}
					aria-label={`Add book (${size})`}
				/>
			))}
		</div>
	),
});
function ToggleExample() {
	const [selected, setSelected] = useState(false);
	return (
		<IconButton
			icon={<Plus />}
			aria-label="Select book"
			aria-pressed={selected}
			onClick={() => setSelected((value) => !value)}
		/>
	);
}
export const Toggle = meta.story({ render: () => <ToggleExample /> });
