import { MoreHorizontal } from "lucide-react";
import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";

import { IconButton } from "@/components/ui/icon-button";

import styles from "./OverflowMenu.module.css";

export type OverflowMenuItem = {
	label: string;
	onSelect: () => void;
	icon?: ReactNode;
	tone?: "default" | "danger";
	disabled?: boolean;
};

export type OverflowMenuProps = {
	/** Accessible name for the trigger, e.g. "More actions for The Quiet Forest". */
	label: string;
	items: OverflowMenuItem[];
	size?: "sm" | "md";
	placement?: "bottom" | "top";
	className?: string;
};

export function OverflowMenu({
	label,
	items,
	size = "md",
	placement = "bottom",
	className,
}: OverflowMenuProps) {
	const [open, setOpen] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);
	const menu = useRef<HTMLDivElement>(null);
	const menuId = useId();
	const wrapper = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const first = menu.current?.querySelector<HTMLButtonElement>(
			'[role="menuitem"]:not(:disabled)',
		);
		first?.focus();
	}, [open]);

	useEffect(() => {
		if (!open) return;
		function closeOnOutside(event: PointerEvent) {
			if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
		}
		document.addEventListener("pointerdown", closeOnOutside);
		return () => document.removeEventListener("pointerdown", closeOnOutside);
	}, [open]);

	function close(restoreFocus = true) {
		setOpen(false);
		if (restoreFocus) trigger.current?.focus();
	}

	function moveFocus(direction: 1 | -1 | "first" | "last") {
		const entries = [
			...(menu.current?.querySelectorAll<HTMLButtonElement>(
				'[role="menuitem"]:not(:disabled)',
			) ?? []),
		];
		if (!entries.length) return;
		const current = entries.indexOf(
			document.activeElement as HTMLButtonElement,
		);
		let next: number;
		if (direction === "first") next = 0;
		else if (direction === "last") next = entries.length - 1;
		else next = (current + direction + entries.length) % entries.length;
		entries[next]?.focus();
	}

	function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		if (event.key === "ArrowDown") {
			event.preventDefault();
			moveFocus(1);
		} else if (event.key === "ArrowUp") {
			event.preventDefault();
			moveFocus(-1);
		} else if (event.key === "Home") {
			event.preventDefault();
			moveFocus("first");
		} else if (event.key === "End") {
			event.preventDefault();
			moveFocus("last");
		} else if (event.key === "Escape") {
			event.preventDefault();
			close();
		} else if (event.key === "Tab") {
			setOpen(false);
		}
	}

	return (
		<div
			ref={wrapper}
			className={styles.wrapper + (className ? " " + className : "")}
		>
			<IconButton
				ref={trigger}
				icon={<MoreHorizontal aria-hidden="true" />}
				aria-label={label}
				aria-haspopup="menu"
				aria-expanded={open}
				aria-controls={open ? menuId : undefined}
				size={size}
				variant="ghost"
				onClick={() => setOpen((value) => !value)}
				onKeyDown={(event) => {
					if (event.key === "ArrowDown") {
						event.preventDefault();
						setOpen(true);
					}
				}}
			/>
			{open && (
				<div
					ref={menu}
					id={menuId}
					role="menu"
					aria-label={label}
					className={
						placement === "top"
							? styles.menu + " " + styles.menuTop
							: styles.menu
					}
					onKeyDown={onMenuKeyDown}
				>
					{items.map((item) => (
						<button
							key={item.label}
							type="button"
							role="menuitem"
							tabIndex={-1}
							disabled={item.disabled}
							className={
								item.tone === "danger"
									? `${styles.item} ${styles.danger}`
									: styles.item
							}
							onClick={() => {
								close(false);
								item.onSelect();
							}}
						>
							{item.icon && (
								<span className={styles.icon} aria-hidden="true">
									{item.icon}
								</span>
							)}
							<span>{item.label}</span>
						</button>
					))}
				</div>
			)}
		</div>
	);
}
