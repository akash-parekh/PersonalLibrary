import type { ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";

import styles from "./IconButton.module.css";

export interface IconButtonProps
	extends Omit<
		ButtonProps,
		| "children"
		| "startIcon"
		| "endIcon"
		| "fullWidth"
		| "loadingText"
		| "aria-label"
	> {
	icon: ReactNode;
	"aria-label": string;
}

export function IconButton({
	icon,
	variant = "ghost",
	size = "md",
	className,
	"aria-label": ariaLabel,
	...props
}: IconButtonProps) {
	const classes = [styles.iconButton, styles[size], className]
		.filter(Boolean)
		.join(" ");

	return (
		<Button
			{...props}
			variant={variant}
			size={size}
			className={classes}
			aria-label={ariaLabel}
			startIcon={icon}
		/>
	);
}
