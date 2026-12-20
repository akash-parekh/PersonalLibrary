import { LoaderCircle } from "lucide-react";
import type { ComponentPropsWithRef, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant =
	| "primary"
	| "secondary"
	| "outline"
	| "ghost"
	| "destructive";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ComponentPropsWithRef<"button"> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	loading?: boolean;
	loadingText?: string;
	fullWidth?: boolean;
	startIcon?: ReactNode;
	endIcon?: ReactNode;
}

export function Button({
	variant = "primary",
	size = "md",
	type = "button",
	loading = false,
	loadingText,
	fullWidth = false,
	disabled = false,
	startIcon,
	endIcon,
	className,
	children,
	...props
}: ButtonProps) {
	const classes = [
		styles.button,
		styles[variant],
		styles[size],
		fullWidth && styles.fullWidth,
		className,
	]
		.filter(Boolean)
		.join(" ");

	return (
		<button
			{...props}
			type={type}
			className={classes}
			disabled={disabled || loading}
			aria-busy={loading || undefined}
		>
			{loading ? (
				<LoaderCircle className={styles.spinner} aria-hidden="true" />
			) : (
				startIcon && (
					<span className={styles.icon} aria-hidden="true">
						{startIcon}
					</span>
				)
			)}

			{loading && loadingText ? loadingText : children}

			{!loading && endIcon && (
				<span className={styles.icon} aria-hidden="true">
					{endIcon}
				</span>
			)}
		</button>
	);
}
