import type { User } from "@supabase/supabase-js";

export function authRedirectUrl(siteUrl: string | undefined, origin: string) {
	return siteUrl || origin;
}

export function authRedirectError(search: string, hash: string) {
	const query = new URLSearchParams(search.replace(/^\?/, ""));
	const fragment = new URLSearchParams(hash.replace(/^#/, ""));
	const read = (key: string) => fragment.get(key) ?? query.get(key);
	const error = read("error");
	if (!error) return "";
	const code = read("error_code") ?? "";
	const description = read("error_description") ?? "";
	if (
		code === "otp_expired" ||
		/email link|expired|invalid/i.test(description)
	) {
		return "This email link is invalid or expired. Request a fresh link.";
	}
	if (error === "access_denied") {
		return "Google sign-in was cancelled or access was denied.";
	}
	return "Sign-in couldn’t be completed. Try again.";
}

export function authProviders(
	user: Pick<User, "identities" | "app_metadata"> | null | undefined,
) {
	const identities =
		user?.identities
			?.map((identity) => identity.provider)
			.filter((provider): provider is string => !!provider) ?? [];
	if (identities.length) return [...new Set(identities)];
	const metadata = Array.isArray(user?.app_metadata?.providers)
		? user.app_metadata.providers.filter(
				(provider): provider is string => typeof provider === "string",
			)
		: [];
	return [...new Set(metadata)];
}

export function authProviderLabel(provider: string) {
	if (provider === "email") return "Email and password";
	if (provider === "google") return "Google";
	return provider;
}

export function googleSignInErrorMessage(code: string) {
	if (code === "SIGN_IN_CANCELED") return "Google sign-in was cancelled.";
	if (code === "NO_CREDENTIAL_AVAILABLE")
		return "No Google account is available on this device. Add one in Android settings and try again.";
	if (code === "PROVIDER_CONFIGURATION_ERROR")
		return "Google Play services is unavailable or needs an update.";
	if (code === "NOT_INITIALIZED")
		return "Google sign-in isn’t available. Restart the app and try again.";
	return "";
}
