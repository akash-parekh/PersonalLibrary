import { X } from "lucide-react";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import styles from "./Snackbar.module.css";
import { SnackbarContext, type SnackbarOptions } from "./snackbar-context";

type ActiveSnackbar = SnackbarOptions & { id: number };

export function SnackbarProvider({ children }: { children: ReactNode }) {
	const [current, setCurrent] = useState<ActiveSnackbar | null>(null);
	const [paused, setPaused] = useState(false);
	const nextId = useRef(0);
	const timer = useRef<number | null>(null);

	const dismiss = useCallback(() => {
		setCurrent(null);
		setPaused(false);
	}, []);

	const showSnackbar = useCallback((options: SnackbarOptions) => {
		nextId.current += 1;
		setPaused(false);
		setCurrent({ ...options, id: nextId.current });
	}, []);

	useEffect(() => {
		if (!current) return;
		if (paused) return;
		const delay = current.duration ?? 9000;
		timer.current = window.setTimeout(() => {
			setCurrent((active) => (active?.id === current.id ? null : active));
		}, delay);
		return () => {
			if (timer.current !== null) window.clearTimeout(timer.current);
			timer.current = null;
		};
	}, [current, paused]);

	async function runAction() {
		if (!current?.onAction) return;
		const action = current.onAction;
		dismiss();
		try {
			await action();
		} catch (error) {
			nextId.current += 1;
			setCurrent({
				id: nextId.current,
				message:
					error instanceof Error
						? error.message
						: "That action didn’t finish. Try again.",
			});
		}
	}

	return (
		<SnackbarContext.Provider value={{ showSnackbar }}>
			{children}
			<div className={styles.viewport} aria-live="polite">
				{current && (
					<div
						key={current.id}
						className={styles.snackbar}
						role="status"
						onFocus={() => setPaused(true)}
						onBlur={(event) => {
							if (!event.currentTarget.contains(event.relatedTarget))
								setPaused(false);
						}}
						onMouseEnter={() => setPaused(true)}
						onMouseLeave={() => setPaused(false)}
					>
						<p className={styles.message}>{current.message}</p>
						{current.actionLabel && current.onAction && (
							<button
								type="button"
								className={styles.action}
								onClick={() => void runAction()}
							>
								{current.actionLabel}
							</button>
						)}
						<button
							type="button"
							className={styles.dismiss}
							aria-label="Dismiss notification"
							onClick={dismiss}
						>
							<X aria-hidden="true" />
						</button>
					</div>
				)}
			</div>
		</SnackbarContext.Provider>
	);
}
