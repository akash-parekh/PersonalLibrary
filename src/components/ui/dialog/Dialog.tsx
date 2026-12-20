import { X } from "lucide-react";
import {
	type ReactNode,
	type RefObject,
	useEffect,
	useId,
	useRef,
} from "react";
import { createPortal } from "react-dom";

import { IconButton } from "@/components/ui/icon-button";

import styles from "./Dialog.module.css";

export type DialogProps = {
	/** Controls the native modal dialog. */
	open: boolean;
	/** Called for the close button, Escape, and backdrop activation. */
	onClose: () => void;
	title: string;
	description?: string;
	children?: ReactNode;
	footer?: ReactNode;
	size?: "sm" | "md";
	/** "sheet" presents as a bottom sheet on compact viewports. */
	placement?: "center" | "sheet";
	/** Set to false while an operation is in progress to block dismissal. */
	dismissible?: boolean;
	/** Moves initial focus after showModal() when a specific control is better. */
	initialFocusRef?: RefObject<HTMLElement | null>;
};

export function Dialog({
	open,
	onClose,
	title,
	description,
	children,
	footer,
	size = "md",
	placement = "center",
	dismissible = true,
	initialFocusRef,
}: DialogProps) {
	const dialog = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();

	useEffect(() => {
		const element = dialog.current;
		if (!element) return;
		if (open && !element.open) {
			element.showModal();
			initialFocusRef?.current?.focus();
		} else if (!open && element.open) {
			element.close();
		}
	}, [open, initialFocusRef]);

	useEffect(() => {
		if (!open) return;
		const root = document.documentElement;
		const previous = root.style.overflow;
		root.style.overflow = "hidden";
		return () => {
			root.style.overflow = previous;
		};
	}, [open]);

	useEffect(
		() => () => {
			if (dialog.current?.open) dialog.current.close();
		},
		[],
	);

	if (typeof document === "undefined") return null;

	const classes = [
		styles.dialog,
		size === "sm" && styles.sm,
		placement === "sheet" && styles.sheet,
	]
		.filter(Boolean)
		.join(" ");

	return createPortal(
		<dialog
			ref={dialog}
			className={classes}
			aria-labelledby={titleId}
			aria-describedby={description ? descriptionId : undefined}
			onCancel={(event) => {
				event.preventDefault();
				if (dismissible) onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget && dismissible) onClose();
			}}
		>
			<div className={styles.header}>
				<h2 id={titleId} className={styles.title}>
					{title}
				</h2>
				<IconButton
					icon={<X aria-hidden="true" />}
					aria-label="Close dialog"
					size="sm"
					variant="ghost"
					disabled={!dismissible}
					onClick={onClose}
				/>
			</div>
			{description && (
				<p id={descriptionId} className={styles.description}>
					{description}
				</p>
			)}
			{children && <div className={styles.body}>{children}</div>}
			{footer && <div className={styles.footer}>{footer}</div>}
		</dialog>,
		document.body,
	);
}
