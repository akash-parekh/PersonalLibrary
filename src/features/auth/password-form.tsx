import { type FormEvent, useState } from "react";
import { supabase } from "@/backend/supabase";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import styles from "@/features/library/components/library-ui.module.css";
import { useAuth } from "./auth-context";

export function PasswordForm({ onDone }: { onDone?: () => void }) {
	const auth = useAuth()!;
	const online = useOnlineStatus();
	const hasPassword = auth.providers.includes("email");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [saved, setSaved] = useState(false);
	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (busy || !online) return;
		const form = e.currentTarget;
		const data = new FormData(form);
		const password = String(data.get("next"));
		setSaved(false);
		if (password !== data.get("confirm")) {
			setError("New passwords don’t match. Confirm your new password again.");
			form.querySelector<HTMLInputElement>("[name=confirm]")?.focus();
			return;
		}
		setBusy(true);
		setError("");
		try {
			const current = String(data.get("current"));
			if (!onDone && hasPassword) {
				const { error } = await supabase!.auth.signInWithPassword({
					email: auth.email,
					password: current,
				});
				if (error) throw error;
			}
			const { error } = await supabase!.auth.updateUser({
				password,
				...(!onDone && hasPassword ? { current_password: current } : {}),
			});
			if (error) throw error;
			form.reset();
			setSaved(true);
			onDone?.();
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Password update failed. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}
	return (
		<form className={styles.section} onSubmit={submit}>
			<fieldset
				className={styles.fieldset}
				disabled={busy}
				aria-label={
					onDone
						? "Reset password"
						: hasPassword
							? "Change password"
							: "Set password"
				}
			>
				{!onDone && hasPassword && (
					<label className={styles.field}>
						Current password
						<input
							required
							className={styles.control}
							name="current"
							type="password"
							autoComplete="current-password"
						/>
					</label>
				)}
				<label className={styles.field}>
					{hasPassword ? "New password" : "Password"} (at least 8 characters)
					<input
						required
						className={styles.control}
						name="next"
						type="password"
						autoComplete="new-password"
						minLength={8}
					/>
				</label>
				<label className={styles.field}>
					Confirm new password
					<input
						required
						className={styles.control}
						name="confirm"
						type="password"
						autoComplete="new-password"
						minLength={8}
					/>
				</label>
			</fieldset>
			{error && <p role="alert">{error}</p>}
			{saved && (
				<p role="status">
					{hasPassword ? "Password changed." : "Password set."}
				</p>
			)}
			{!online && <p role="status">Reconnect to update your password.</p>}
			<div className={styles.actions}>
				<Button
					type="submit"
					disabled={!online}
					loading={busy}
					loadingText="Saving…"
				>
					{hasPassword ? "Save password" : "Set password"}
				</Button>
			</div>
		</form>
	);
}
