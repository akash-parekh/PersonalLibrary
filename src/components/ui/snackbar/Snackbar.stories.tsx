import preview from "../../../../.storybook/preview";
import { Button } from "../button";
import { SnackbarProvider } from "./Snackbar";
import { useSnackbar } from "./snackbar-context";

function SnackbarExample() {
	const { showSnackbar } = useSnackbar();
	return (
		<Button
			onClick={() =>
				showSnackbar({
					message: "Status updated for “The Quiet Forest”.",
					actionLabel: "Undo",
					onAction: () => undefined,
				})
			}
		>
			Show snackbar
		</Button>
	);
}

const meta = preview.meta({
	title: "UI/Snackbar",
	component: SnackbarProvider,
});

export const WithUndo = meta.story({
	render: () => (
		<SnackbarProvider>
			<SnackbarExample />
		</SnackbarProvider>
	),
});
