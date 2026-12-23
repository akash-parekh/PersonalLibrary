import { Capacitor } from "@capacitor/core";
import type { User } from "@supabase/supabase-js";
import { BookOpen } from "lucide-react";
import {
	type FormEvent,
	type ReactNode,
	useCallback,
	useEffect,
	useState,
} from "react";
import { supabase } from "@/backend/supabase";
import { LoadingState } from "@/components/shared/page-state/PageState";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { useActionFocus } from "@/components/shared/use-action-focus";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import styles from "@/features/library/components/library-ui.module.css";
import { clearOwner, selectOwner } from "@/offline/snapshot";
import { AuthContext } from "./auth-context";
import {
	authProviders,
	authRedirectError,
	authRedirectUrl,
} from "./auth-helpers";
import { GoogleMark } from "./google-mark";
import { nativeGoogleEnabled, signInWithGoogleNative } from "./google-native";
import { PasswordForm } from "./password-form";

export function AuthGate({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [ready, setReady] = useState(false);
	const [locked, setLocked] = useState(false);
	const expire = useCallback(() => setLocked(true), []);
	const [recover, setRecover] = useState(false);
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

					// SIGNED_IN can also fire when a tab regains focus.
					if (event === "PASSWORD_RECOVERY") {
						setRecover(true);
						setLocked(false);
					}
				} else if (event === "SIGNED_OUT") {
					setLocked(true);
					setRecover(false);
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
		setRecover(false);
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
				locked: locked || recover,
				expire,
				email: user.email ?? "",
				userId: user.id,
				providers: authProviders(user),
				signOut,
			}}
		>
			{children}
			{locked ? (
				<SignIn
					initialError=""
					onSignedIn={() => setLocked(false)}
					resumeEmail={user.email}
					discard={() => signOut()}
				/>
			) : recover ? (
				<main className={styles.page + " " + styles.account}>
					<div className={styles.brand}>
						<BookOpen aria-hidden="true" />
						Folio
					</div>
					<h1>Choose a new password</h1>
					<p>Updating {user.email}</p>
					<div className={styles.panel}>
						<PasswordForm onDone={() => setRecover(false)} />
					</div>
					<Button
						variant="secondary"
						onClick={() => void signOut().catch(() => setLocked(true))}
					>
						Cancel and sign out
					</Button>
				</main>
			) : null}
		</AuthContext>
	);
}
function SignIn({
	initialError,
	onSignedIn,
	resumeEmail,
	discard,
}: {
	initialError: string;
	onSignedIn: () => void;
	resumeEmail?: string;
	discard?: () => Promise<void>;
}) {
	const { requestFocus, focusTarget } = useActionFocus();
	const [reset, setReset] = useState(false);
	const online = useOnlineStatus();
	const [signup, setSignup] = useState(false);
	const [busy, setBusy] = useState(false);
	const [googleBusy, setGoogleBusy] = useState(false);
	const [error, setError] = useState(initialError);
	const [message, setMessage] = useState("");
	const [confirmDiscard, setConfirmDiscard] = useState(false);
	const [confirmGoogle, setConfirmGoogle] = useState(false);
	const pending = busy || googleBusy;
	const nativeGoogle = Capacitor.isNativePlatform();
	const googleEnabled = nativeGoogle ? nativeGoogleEnabled : true;
	const googleLoadingText = nativeGoogle
		? "Opening Google…"
		: "Redirecting to Google…";
	async function signInWithGoogle() {
		if (pending || !online) return;
		setGoogleBusy(true);
		setError("");
		setMessage("");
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
	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (pending || !online) return;
		const data = new FormData(event.currentTarget);
		setBusy(true);
		setError("");
		setMessage("");
		const credentials = {
			email: String(data.get("email")).trim(),
			password: String(data.get("password")),
		};
		try {
			const redirectTo = authRedirectUrl(
				import.meta.env.VITE_SITE_URL,
				location.origin,
			);
			if (reset) {
				const { error } = await supabase!.auth.resetPasswordForEmail(
					credentials.email,
					{ redirectTo },
				);
				if (error) throw error;
				setMessage(
					"If an account exists, check your inbox and open the reset link in a new tab.",
				);
				return;
			}
			const result = signup
				? await supabase!.auth.signUp({
						...credentials,
						options: { emailRedirectTo: redirectTo },
					})
				: await supabase!.auth.signInWithPassword(credentials);
			if (result.error) throw result.error;
			if (result.data.session) onSignedIn();
			if (signup && !result.data.session)
				setMessage("Check your email to confirm your account, then sign in.");
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Unable to sign in. Try again.",
			);
		} finally {
			setBusy(false);
		}
	}
	return (
		<main className={styles.page + " " + styles.account}>
			<div className={styles.brand}>
				<BookOpen aria-hidden="true" />
				Folio
			</div>
			<h1>
				{reset
					? "Reset your password"
					: discard
						? "Sign in again"
						: signup
							? "Create your Folio account"
							: "Sign in to Folio"}
			</h1>
			{discard ? (
				<p>
					{reset
						? "Send a reset link to your account email."
						: "Your session ended. Sign in again to resume."}{" "}
					Keep this tab open to preserve drafts.
				</p>
			) : reset ? (
				<p>Enter your email to get a reset link.</p>
			) : null}
			{!online && <p role="status">You’re offline. Reconnect to continue.</p>}
			{error && <p role="alert">{error}</p>}
			{message && <p role="status">{message}</p>}
			{!reset && googleEnabled && (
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
			)}
			{!reset && googleEnabled && (
				<p className={styles.muted}>or continue with email</p>
			)}
			<form className={styles.panel} onSubmit={submit} aria-busy={pending}>
				<fieldset className={styles.fieldset} disabled={pending}>
					<label className={styles.field}>
						Email
						<input
							className={styles.control}
							ref={focusTarget("email")}
							name="email"
							defaultValue={resumeEmail}
							readOnly={!!discard}
							type="email"
							autoComplete="email"
							required
						/>
					</label>
					{!reset && (
						<label className={styles.field}>
							{signup ? "Password (at least 8 characters)" : "Password"}
							<input
								className={styles.control}
								key={signup ? "new" : "existing"}
								ref={focusTarget("password")}
								name="password"
								type="password"
								autoComplete={signup ? "new-password" : "current-password"}
								minLength={signup ? 8 : undefined}
								required
							/>
						</label>
					)}
				</fieldset>
				<div className={styles.actions}>
					<Button
						ref={focusTarget("submit")}
						fullWidth
						type="submit"
						disabled={!online || pending}
						loading={busy}
						loadingText={
							reset
								? "Sending link…"
								: signup
									? "Creating account…"
									: "Signing in…"
						}
					>
						{reset ? "Send reset link" : signup ? "Create account" : "Sign in"}
					</Button>
					{!signup && (
						<Button
							variant="ghost"
							disabled={pending}
							onClick={() => {
								requestFocus(
									discard ? (reset ? "password" : "submit") : "email",
								);
								setReset(!reset);
								setError("");
								setMessage("");
							}}
						>
							{reset ? "Back to sign in" : "Forgot password?"}
						</Button>
					)}
					{discard ? (
						<Button
							variant="secondary"
							disabled={pending}
							onClick={() => setConfirmDiscard(true)}
						>
							Discard drafts and sign out
						</Button>
					) : (
						!reset && (
							<Button
								variant="secondary"
								disabled={pending}
								onClick={() => {
									requestFocus("email");
									setSignup(!signup);
									setError("");
									setMessage("");
								}}
							>
								{signup ? "Already have an account? Sign in" : "Create account"}
							</Button>
						)
					)}
				</div>
			</form>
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
