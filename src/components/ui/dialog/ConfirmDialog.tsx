import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { Dialog } from "./Dialog";

export type ConfirmDialogProps = {
	open: boolean;
	title: string;
	description?: string;
	children?: ReactNode;
	confirmLabel?: string;
	cancelLabel?: string;
	tone?: "default" | "danger";
	loading?: boolean;
	loadingText?: string;
	dismissible?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
};

/**
 * A destructive or consequential confirmation built on the native Dialog.
 * Replaces window.confirm so every prompt has a title, context and scrim.
 */
export function ConfirmDialog({
	open,
	title,
	description,
	children,
	confirmLabel = "Confirm",
	cancelLabel = "Cancel",
	tone = "default",
	loading = false,
	loadingText,
	dismissible = true,
	onConfirm,
	onCancel,
}: ConfirmDialogProps) {
	return (
		<Dialog
			open={open}
			onClose={() => {
				if (!loading) onCancel();
			}}
			title={title}
			description={description}
			size="sm"
			dismissible={dismissible && !loading}
			footer={
				<>
					<Button variant="secondary" disabled={loading} onClick={onCancel}>
						{cancelLabel}
					</Button>
					<Button
						variant={tone === "danger" ? "destructive" : "primary"}
						loading={loading}
						loadingText={loadingText}
						disabled={loading}
						onClick={onConfirm}
					>
						{confirmLabel}
					</Button>
				</>
			}
		>
			{children}
		</Dialog>
	);
}
