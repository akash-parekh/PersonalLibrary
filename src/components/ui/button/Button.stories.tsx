import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";
import preview from "../../../../.storybook/preview";
import { Button } from "./Button";

const meta = preview.meta({
	title: "UI/Button",
	component: Button,
	tags: ["autodocs"],
	args: { children: "Add Book" },
	argTypes: {
		variant: {
			control: "select",
			options: ["primary", "secondary", "outline", "ghost", "destructive"],
		},
		size: { control: "select", options: ["sm", "md", "lg"] },
		startIcon: { control: false },
		endIcon: { control: false },
	},
	parameters: { layout: "padded" },
});

export const Primary = meta.story({});
export const Secondary = meta.story({ args: { variant: "secondary" } });
export const Disabled = meta.story({ args: { disabled: true } });
export const Loading = meta.story({
	args: { loading: true, loadingText: "Adding book…" },
});
export const WithIcons = meta.story({
	args: { startIcon: <Plus />, endIcon: <ArrowRight /> },
});
export const LongLabel = meta.story({
	args: {
		children: "Add this book to your personal reading collection",
		fullWidth: true,
	},
});
export const VariantsAndSizes = meta.story({
	render: () => (
		<div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
			{(
				["primary", "secondary", "outline", "ghost", "destructive"] as const
			).map((variant) => (
				<div
					key={variant}
					style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
				>
					{(["sm", "md", "lg"] as const).map((size) => (
						<Button key={size} variant={variant} size={size}>
							{variant} {size}
						</Button>
					))}
				</div>
			))}
		</div>
	),
});

function InteractionExample() {
	const [count, setCount] = useState(0);
	return (
		<div>
			<Button onClick={() => setCount((value) => value + 1)}>Add Book</Button>
			<p role="status">Activated {count} times</p>
		</div>
	);
}
export const KeyboardAndClick = meta.story({
	render: () => <InteractionExample />,
});
