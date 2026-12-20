import { CircleAlert, LoaderCircle, WifiOff } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button } from "@/components/ui/button";
import styles from "./PageState.module.css";

export function LoadingState({
	label = "Loading your page…",
	skeletons = false,
}: {
	label?: string;
	skeletons?: boolean;
}) {
	return (
		<section className={styles.state} aria-label="Loading content">
			<LoaderCircle className={styles.spinner} aria-hidden="true" />
			<p role="status">{label}</p>
			{skeletons && (
				<div className={styles.skeletons} aria-hidden="true" aria-busy="true">
					{[0, 1, 2, 3].map((index) => (
						<div key={index} className={styles.skeleton} />
					))}
				</div>
			)}
		</section>
	);
}
export function ErrorState({
	title = "Something went wrong",
	message = "We couldn’t display this content. Please try again.",
	onRetry,
	children,
}: {
	title?: string;
	message?: string;
	onRetry?: () => void;
	children?: ReactNode;
}) {
	const heading = useId();
	return (
		<section className={styles.state} aria-labelledby={heading}>
			<CircleAlert aria-hidden="true" />
			<div role="alert">
				<h2 id={heading}>{title}</h2>
				<p className={styles.message}>{message}</p>
			</div>
			{onRetry && <Button onClick={onRetry}>Try again</Button>}
			{children}
		</section>
	);
}
export function OfflineNotice() {
	return (
		<div className={styles.offline} role="status">
			<WifiOff aria-hidden="true" />
			<p>
				You’re offline. Browse your saved collection in read-only mode. Folio
				will refresh it when you reconnect.
			</p>
		</div>
	);
}
