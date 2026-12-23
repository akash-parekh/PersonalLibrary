import assert from "node:assert/strict";
import test from "node:test";
import {
	authProviderLabel,
	authProviders,
	authRedirectError,
	authRedirectUrl,
	googleSignInErrorMessage,
} from "./auth-helpers.ts";

test("auth redirect URL prefers the configured site URL", () => {
	assert.equal(
		authRedirectUrl(
			"https://folio.example/PersonalLibrary/",
			"http://127.0.0.1:5173",
		),
		"https://folio.example/PersonalLibrary/",
	);
	assert.equal(
		authRedirectUrl(undefined, "http://127.0.0.1:5173"),
		"http://127.0.0.1:5173",
	);
	assert.equal(
		authRedirectUrl("", "http://127.0.0.1:5173"),
		"http://127.0.0.1:5173",
	);
});

test("redirect errors distinguish cancelled Google sign-in from expired email links", () => {
	assert.equal(authRedirectError("", ""), "");
	assert.match(
		authRedirectError("?error=access_denied", ""),
		/Google sign-in was cancelled/,
	);
	assert.match(
		authRedirectError(
			"",
			"#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
		),
		/email link is invalid or expired/,
	);
	assert.match(
		authRedirectError(
			"?error=server_error&error_description=Something+went+wrong",
			"",
		),
		/couldn’t be completed/,
	);
});

test("auth providers prefer identities and fall back to metadata", () => {
	assert.deepEqual(
		authProviders({
			identities: [
				{ provider: "email" },
				{ provider: "google" },
				{ provider: "google" },
			],
			app_metadata: { providers: ["email"] },
		}),
		["email", "google"],
	);
	assert.deepEqual(
		authProviders({
			identities: [],
			app_metadata: { providers: ["google"] },
		}),
		["google"],
	);
	assert.deepEqual(authProviders(null), []);
	assert.equal(authProviderLabel("email"), "Email and password");
	assert.equal(authProviderLabel("google"), "Google");
	assert.equal(authProviderLabel("github"), "github");
});

test("native Google errors map to friendly messages", () => {
	assert.equal(
		googleSignInErrorMessage("SIGN_IN_CANCELED"),
		"Google sign-in was cancelled.",
	);
	assert.match(
		googleSignInErrorMessage("NO_CREDENTIAL_AVAILABLE"),
		/No Google account is available/,
	);
	assert.match(
		googleSignInErrorMessage("PROVIDER_CONFIGURATION_ERROR"),
		/Google Play services/,
	);
	assert.match(
		googleSignInErrorMessage("NOT_INITIALIZED"),
		/not available|isn’t available/,
	);
	assert.equal(googleSignInErrorMessage("unexpected_error"), "");
});
