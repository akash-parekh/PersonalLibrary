import { Capacitor } from "@capacitor/core";
import type { User } from "@supabase/supabase-js";
import { BookOpen } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { supabase } from "@/backend/supabase";
import { LoadingState } from "@/components/shared/page-state/PageState";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import styles from "@/features/library/components/library-ui.module.css";
import { clearOwner, selectOwner } from "@/offline/snapshot";
import { AuthContext } from "./auth-context";
import {
	authRedirectError,
	authRedirectUrl,
	hasGoogleIdentity,
} from "./auth-helpers";
import { GoogleMark } from "./google-mark";
import { nativeGoogleEnabled, signInWithGoogleNative } from "./google-native";

export function AuthGate({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [ready, setReady] = useState(false);
	const [locked, setLocked] = useState(false);
	const expire = useCallback(() => setLocked(true), []);
	const [error, setError] = useState(() =>
		authRedirectError(location.search, location.hash),
	);
	useEffect(() => {
		if (!supabase) return;
		let active = true;
		let observed = false;
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((event, next) => {
			observed = true;
			if (active) {
				if (next || event === "SIGNED_OUT" || event === "INITIAL_SESSION") {
					// Do not wait on browser storage inside an Auth callback.
					void selectOwner(next?.user.id ?? null).catch(() => {});
				}
				if (next) {
					setUser(next.user);
				} else if (event === "SIGNED_OUT") {
					setLocked(true);
				}
				setReady(true);
			}
		});
		supabase.auth
			.getSession()
			.then(({ data, error }) => {
				if (!active || observed) return;
				if (!error)
					void selectOwner(data.session?.user.id ?? null).catch(() => {});
				setUser(data.session?.user ?? null);
				if (error) setError(error.message);
				setReady(true);
			})
			.catch(() => {
				if (active) {
					setError("Could not restore your session. Reload to try again.");
					setReady(true);
				}
			});
		return () => {
			active = false;
			subscription.unsubscribe();
		};
	}, []);
	if (!supabase)
		return (
			<main className={styles.page + " " + styles.account}>
				<h1>Connect Folio to Supabase</h1>
				<p>
					Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local,
					then restart the development server.
				</p>
			</main>
		);
	if (!ready) return <LoadingState label="Restoring your session…" />;
	if (!user)
		return <SignIn initialError={error} onSignedIn={() => setLocked(false)} />;
	async function signOut(notice = "") {
		const { error } = await supabase!.auth.signOut({ scope: "local" });
		if (error && (await supabase!.auth.getSession()).data.session) throw error;
		const cleared = await clearOwner(user!.id).then(
			() => true,
			() => false,
		);
		setUser(null);
		setLocked(false);
		const warning = !cleared
			? "Signed out. Couldn’t confirm that the offline copy was erased. Clear this site’s data before sharing the device."
			: error
				? "Signed out on this device. Server revocation could not be confirmed."
				: "";
		setError([notice, warning].filter(Boolean).join(" "));
	}
	return (
		<AuthContext
			key={user.id}
			value={{
				locked: locked,
				expire,
				email: user.email ?? "",
				googleLinked: hasGoogleIdentity(user.identities),
				userId: user.id,
				signOut,
			}}
		>
			{children}
			{locked ? (
				<SignIn
					initialError=""
					onSignedIn={() => setLocked(false)}
					discard={() => signOut()}
				/>
			) : null}
		</AuthContext>
	);
}
function SignIn({
	initialError,
	onSignedIn,
	discard,
}: {
	initialError: string;
	onSignedIn: () => void;
	discard?: () => Promise<void>;
}) {
	const online = useOnlineStatus();
	const [googleBusy, setGoogleBusy] = useState(false);
	const [error, setError] = useState(initialError);
	const [confirmDiscard, setConfirmDiscard] = useState(false);
	const [confirmGoogle, setConfirmGoogle] = useState(false);
	const pending = googleBusy;
	const nativeGoogle = Capacitor.isNativePlatform();
	const googleEnabled = nativeGoogle ? nativeGoogleEnabled : true;
	const googleLoadingText = nativeGoogle
		? "Opening Google…"
		: "Redirecting to Google…";
	async function signInWithGoogle() {
		if (pending || !online) return;
		setGoogleBusy(true);
		setError("");
		try {
			if (nativeGoogle) {
				await signInWithGoogleNative();
				setGoogleBusy(false);
				onSignedIn();
				return;
			}
			const { error } = await supabase!.auth.signInWithOAuth({
				provider: "google",
				options: {
					redirectTo: authRedirectUrl(
						import.meta.env.VITE_SITE_URL,
						location.origin,
					),
					queryParams: { prompt: "select_account" },
				},
			});
			if (error) throw error;
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Unable to continue with Google. Try again.",
			);
			setGoogleBusy(false);
		}
	}
	return (
		<main className={styles.page + " " + styles.account}>
			<div className={styles.brand}>
				<BookOpen aria-hidden="true" />
				Folio
			</div>
			<h1>{discard ? "Sign in again" : "Sign in to Folio"}</h1>
			{discard && (
				<p>
					Your session ended. Sign in again to resume. Keep this tab open to
					preserve drafts.
				</p>
			)}
			{!online && <p role="status">You’re offline. Reconnect to continue.</p>}
			{error && <p role="alert">{error}</p>}
			{googleEnabled ? (
				<div className={styles.actions}>
					<Button
						fullWidth
						variant="outline"
						startIcon={<GoogleMark />}
						disabled={!online || pending}
						loading={googleBusy}
						loadingText={googleLoadingText}
						onClick={() => {
							if (discard) setConfirmGoogle(true);
							else void signInWithGoogle();
						}}
					>
						Continue with Google
					</Button>
				</div>
			) : (
				<p role="alert">Google sign-in isn’t configured in this build.</p>
			)}
			{discard && (
				<Button
					variant="secondary"
					disabled={pending}
					onClick={() => setConfirmDiscard(true)}
				>
					Discard drafts and sign out
				</Button>
			)}
			{confirmDiscard && discard && (
				<ConfirmDialog
					open
					title="Discard drafts and leave this account?"
					description="Unsaved drafts in this tab will be cleared from this device. Your saved books stay in your account."
					confirmLabel="Discard drafts and sign out"
					tone="danger"
					onCancel={() => setConfirmDiscard(false)}
					onConfirm={() => {
						setConfirmDiscard(false);
						void discard().catch(() =>
							setError("Could not sign out. Reconnect and try again."),
						);
					}}
				/>
			)}
			{confirmGoogle && discard && (
				<ConfirmDialog
					open
					title="Continue with Google and discard drafts?"
					description={
						nativeGoogle
							? "Signing in with Google can switch accounts and clear unsaved drafts in this tab from this device. Your saved books stay in your account."
							: "Signing in with Google reloads this page, so unsaved drafts in this tab will be cleared from this device. Your saved books stay in your account."
					}
					confirmLabel="Discard drafts and continue"
					loading={googleBusy}
					loadingText={googleLoadingText}
					onCancel={() => {
						if (!googleBusy) setConfirmGoogle(false);
					}}
					onConfirm={() => {
						setConfirmGoogle(false);
						void signInWithGoogle();
					}}
				/>
			)}
		</main>
	);
}
