import { Capacitor } from "@capacitor/core";
import { supabase } from "@/backend/supabase";
import { googleSignInErrorMessage } from "./auth-helpers";

const webClientId = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ?? "";

export const nativeGoogleEnabled =
	Capacitor.getPlatform() === "android" && Boolean(webClientId);

let initialized = false;

function errorCode(error: unknown) {
	if (!error || typeof error !== "object" || !("code" in error)) return "";
	const code = (error as { code?: unknown }).code;
	return typeof code === "string" ? code : "";
}

async function noncePair() {
	const raw = btoa(
		String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))),
	);
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(raw),
	);
	const hashed = Array.from(new Uint8Array(digest), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
	return { raw, hashed };
}

export async function signInWithGoogleNative() {
	if (!nativeGoogleEnabled || !supabase)
		throw new Error("Google sign-in isn’t configured in this build.");
	const { GoogleSignIn } = await import("@capawesome/capacitor-google-sign-in");
	try {
		if (!initialized) {
			await GoogleSignIn.initialize({ clientId: webClientId });
			initialized = true;
		}
		const nonce = await noncePair();
		const result = await GoogleSignIn.signIn({ nonce: nonce.hashed });
		const { error } = await supabase.auth.signInWithIdToken({
			provider: "google",
			token: result.idToken,
			nonce: nonce.raw,
		});
		if (error) throw error;
	} catch (error) {
		const message = googleSignInErrorMessage(errorCode(error));
		throw message ? new Error(message) : error;
	}
}
