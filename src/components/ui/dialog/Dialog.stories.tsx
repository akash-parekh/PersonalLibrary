import { useState } from "react";
import preview from "../../../../.storybook/preview";
import { Button } from "../button";
import { ConfirmDialog } from "./ConfirmDialog";
import { Dialog } from "./Dialog";

const meta = preview.meta({
	title: "UI/Dialog",
	parameters: { layout: "padded" },
});

function DialogExample({ placement }: { placement?: "center" | "sheet" }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button onClick={() => setOpen(true)}>Open dialog</Button>
			<Dialog
				open={open}
				onClose={() => setOpen(false)}
				title="Update reading progress"
				description="Saved separately from ownership and reading status."
				placement={placement}
				footer={
					<>
						<Button variant="secondary" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button onClick={() => setOpen(false)}>Save progress</Button>
					</>
				}
			>
				<p>
					This example keeps the focus inside the dialog and returns it to the
					trigger when closed.
				</p>
			</Dialog>
		</>
	);
}

export const CenterDialog = meta.story({
	render: () => <DialogExample />,
});

export const BottomSheet = meta.story({
	render: () => <DialogExample placement="sheet" />,
});

export const DestructiveConfirm = meta.story({
	render: () => (
		<ConfirmDialog
			open
			title="Archive this book?"
			description="This hides the book from your shelves. Its notes, rating and reading history are kept."
			confirmLabel="Archive book"
			tone="danger"
			onConfirm={() => undefined}
			onCancel={() => undefined}
		/>
	),
});
