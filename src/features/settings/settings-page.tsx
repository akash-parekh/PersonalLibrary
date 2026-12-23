import { FunctionsHttpError } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import ThemeSwitcher from "@/app/navigation/theme-switcher";
import { useTheme } from "@/app/theme/theme-context";
import { supabase } from "@/backend/supabase";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import { useAuth } from "@/features/auth/auth-context";
import { authProviderLabel } from "@/features/auth/auth-helpers";
import { PasswordForm } from "@/features/auth/password-form";
import { Archive } from "@/features/library/collection-controls";
import { PageHeader } from "@/features/library/components/library-ui";
import styles from "@/features/library/components/library-ui.module.css";
import { useLibrary } from "@/features/library/library-context";
import { shellReady } from "@/offline/shell";
import { DataTransfer } from "./data-transfer";

export default function SettingsPage() {
	const { theme, resolvedTheme } = useTheme();
	const auth = useAuth();
	const [accountError, setAccountError] = useState("");
	const [signingOut, setSigningOut] = useState(false);
	const [confirmSignOut, setConfirmSignOut] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const { books, drafts, persistent, sync, reloadBooks } = useLibrary();
	const draftCount = Object.keys(drafts).length;
	const online = useOnlineStatus();
	const [ready, setReady] = useState(false);
	useEffect(() => {
		if (persistent) void shellReady.then(setReady);
	}, [persistent]);
	async function signOut() {
		if (!auth) return;
		setSigningOut(true);
		setAccountError("");
		try {
			await auth.signOut();
			setConfirmSignOut(false);
		} catch (error) {
			setAccountError(
				error instanceof Error ? error.message : "Sign-out failed. Try again.",
			);
		} finally {
			setSigningOut(false);
		}
	}
	async function deleteAccount() {
		if (!auth || deleting) return;
		setDeleting(true);
		setAccountError("");
		try {
			const { data, error } = await supabase!.functions.invoke(
				"delete-account",
				{
					method: "POST",
					body: {},
				},
			);
			if (error) {
				let message = "";
				if (error instanceof FunctionsHttpError) {
					const body = await error.context.json().catch(() => null);
					if (typeof body?.error === "string") message = body.error;
				}
				throw new Error(
					message ||
						"Account couldn’t be deleted. Try again or check your connection.",
				);
			}
			if (data?.deleted !== true)
				throw new Error("Couldn’t confirm account deletion. Contact support.");
			setConfirmDelete(false);
			const notice =
				data.coversCleared === true
					? ""
					: `Your account was deleted, but some uploaded covers may remain. Contact support to finish removing them. Account reference ${auth.userId}`;
			try {
				await auth.signOut(notice);
			} catch {
				setAccountError(
					(notice || "Your account was deleted.") +
						" Sign-out failed. Clear this site’s data before sharing this device.",
				);
			}
		} catch (error) {
			setConfirmDelete(false);
			setAccountError(
				error instanceof Error
					? error.message
					: "Account couldn’t be deleted. Try again.",
			);
		} finally {
			setDeleting(false);
		}
	}
	return (
		<div className={styles.page}>
			<PageHeader scenic title="Settings" add={false} />

			<section className={styles.panel} aria-labelledby="appearance-heading">
				<h2 id="appearance-heading">Appearance</h2>
				<div className={styles.themeControl}>
					<ThemeSwitcher labels />
				</div>
				{theme === "system" && (
					<p role="status" className={styles.muted}>
						Following your device ·{" "}
						{resolvedTheme === "dark" ? "Dark" : "Light"}
					</p>
				)}
			</section>
			<section className={styles.panel} aria-labelledby="privacy-heading">
				<h2 id="privacy-heading">Account and privacy</h2>
				<p>
					{persistent ? (
						<>
							Signed in as <strong>{auth?.email}</strong>
						</>
					) : (
						"Preview only. Reloading clears your books and drafts."
					)}
				</p>
				{auth && auth.providers.length > 0 && (
					<p className={styles.muted}>
						Sign-in methods:{" "}
						{auth.providers.map(authProviderLabel).join(" and ")}
					</p>
				)}
				{persistent && (
					<>
						<p className={styles.muted}>
							Your books, notes and uploads are private. Reloading or signing
							out clears unsaved drafts.
						</p>
						<details>
							<summary>Where your data is stored</summary>
							<p>
								Supabase stores your collection. This device keeps your session
								and theme preference. Catalogue searches and linked covers
								contact Hardcover or Google Books.
							</p>
						</details>
					</>
				)}
				{auth &&
					!auth.providers.includes("email") &&
					auth.providers.includes("google") && (
						<p className={styles.muted}>
							You sign in with Google. There is no separate Folio password.
						</p>
					)}
				{auth?.providers.includes("email") && (
					<details>
						<summary>Change password</summary>
						<PasswordForm />
					</details>
				)}
				{auth && (
					<div className={styles.actions}>
						<Button
							className={styles.signOut}
							loadingText="Signing out…"
							variant="secondary"
							disabled={sync?.writing || deleting}
							loading={signingOut}
							onClick={() => {
								if (draftCount > 0) setConfirmSignOut(true);
								else void signOut();
							}}
						>
							Sign out
						</Button>
						{persistent && (
							<Button
								variant="destructive"
								disabled={!online || sync?.writing || signingOut || deleting}
								onClick={() => setConfirmDelete(true)}
							>
								Delete account
							</Button>
						)}
					</div>
				)}
				{accountError && <p role="alert">{accountError}</p>}
			</section>
			<section className={styles.panel} aria-labelledby="data-heading">
				<h2 id="data-heading">Your data</h2>
				<p>
					{books.length} {books.length === 1 ? "book" : "books"} · {draftCount}{" "}
					{draftCount === 1 ? "draft" : "drafts"}
				</p>
				{persistent && <DataTransfer />}
				<Link to="/library">Review your library</Link>
			</section>
			<Archive />
			<section className={styles.panel} aria-labelledby="offline-heading">
				<h2 id="offline-heading">Connection and offline access</h2>
				<p role="status">
					{!online
						? "Offline"
						: sync?.refreshing
							? "Refreshing your collection…"
							: sync?.readOnly
								? "Read-only mode"
								: "Online"}
					{sync && " · Last synced " + new Date(sync.lastSync).toLocaleString()}
				</p>
				{sync && (
					<>
						<p>
							{sync.refreshing || sync.writing
								? "Updating offline copy…"
								: sync.cached
									? ready
										? "Offline browsing is ready on this device."
										: "Collection saved. Offline startup isn’t ready yet."
									: "Offline copy unavailable. Check browser storage and refresh your collection."}
						</p>
						<details>
							<summary>What’s available offline?</summary>
							<p>
								Read your saved books, archive, notes, goals and series wishes
								on this device. Viewed covers can be cached here until sign-out.
								Folio refreshes when you reconnect. Signing out clears the
								offline copy.
							</p>
						</details>
						<div className={styles.actions}>
							<Button
								variant="secondary"
								disabled={!online || sync.refreshing || sync.writing}
								onClick={() => void reloadBooks?.()}
							>
								Refresh collection
							</Button>
						</div>
					</>
				)}
			</section>
			{confirmSignOut && (
				<ConfirmDialog
					open
					title="Sign out and discard drafts?"
					description={`You have ${draftCount} unsaved ${
						draftCount === 1 ? "draft" : "drafts"
					}. Signing out clears them from this device. Your saved books stay on this account.`}
					confirmLabel="Sign out and discard"
					tone="danger"
					loading={signingOut}
					loadingText="Signing out…"
					onCancel={() => {
						if (!signingOut) setConfirmSignOut(false);
					}}
					onConfirm={() => void signOut()}
				/>
			)}
			{confirmDelete && (
				<ConfirmDialog
					open
					title="Delete your Folio account?"
					description={`Signed in as ${auth?.email}. This permanently erases your account and online library. It cannot be undone.`}
					confirmLabel="Delete account permanently"
					tone="danger"
					loading={deleting}
					loadingText="Deleting account…"
					onCancel={() => {
						if (!deleting) setConfirmDelete(false);
					}}
					onConfirm={() => void deleteAccount()}
				>
					<p>
						Your books, archived books, notes, ratings, reading progress, goals,
						and series wishes will be deleted. We’ll also remove uploaded covers
						and let you know if cleanup is incomplete. Exported files already
						saved on your device are not affected.
					</p>
				</ConfirmDialog>
			)}
		</div>
	);
}
