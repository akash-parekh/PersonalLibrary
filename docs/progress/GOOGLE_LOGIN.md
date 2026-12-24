# Google login

Status: Google-only sign-in UI, native Android Google Sign-In and account
settings are implemented on `feat/google-login` (2026-12-23). Live Google
consent and physical-device verification still need owner-created Google Cloud
credentials.

## Goal

Use Google as Folio's only authentication method and request only basic account
information (`openid`, email and profile). There is no email/password sign-up,
sign-in, reset or password-change UI. Existing accounts keep their library when
their owner signs in with a Google account using the same verified email.

## How existing-account migration works

Supabase Auth automatically links identities that share the same verified email
address to one `auth.users` row. When an existing email/password user chooses
**Continue with Google**:

1. Supabase redirects to Google and receives a verified Google identity.
2. Supabase finds the existing user with the same email and links the Google
   identity to that user.
3. The session keeps the original `user_id`, so every RLS-protected row
   (`books`, `series_wishes`, `reading_goals`, provider limits) and private
   cover folder stays attached to the same account.
4. Google becomes the way into the same account. The legacy password identity
   remains in Supabase during the transition, but Folio never asks for it.

No application-level copy, merge or email-lookup script is needed. Building one
would be an account-takeover risk. Automatic linking only works when the emails
match exactly and the existing account email is verified, which is why hosted
email confirmation must stay enabled. A different Google email or an unlinked
alias cannot be migrated automatically and needs a deliberate, verified account
recovery process (out of scope here).

## Implementation

1. **Google-only sign-in UI (implemented)**
   - The sign-in screen shows only **Continue with Google**.
   - Removed email/password fields, account creation, forgot-password and
     password-reset screens, and the password-change form.
   - Web uses
     `supabase.auth.signInWithOAuth({ provider: "google" })` with the site URL
     as `redirectTo` and `prompt=select_account`.
   - Locked-session recovery stays Google-only and keeps the discard-drafts
     confirmation before an OAuth reload clears unsaved drafts.
   - Cancellation, offline, missing-configuration and native errors show
     friendly messages.
   - Only basic Google profile and email information is requested.
2. **Native Android Google Sign-In (implemented)**
   - Uses `@capawesome/capacitor-google-sign-in` 9.1.0 with Android Credential
     Manager; no embedded WebView OAuth.
   - Initializes with the public web client ID, calls `signIn()` and exchanges
     the returned ID token with
     `supabase.auth.signInWithIdToken({ provider: "google", token, nonce })`.
   - Uses a per-attempt nonce: the SHA-256 hash goes to Google and the raw value
     to Supabase for verification.
   - Maps cancellation, no-credential and Play Services errors to friendly
     messages.
   - The native button is hidden only when `VITE_GOOGLE_WEB_CLIENT_ID` is
     missing; the app then explains that Google sign-in is not configured.
3. **Account settings (implemented)**
   - Shows **Sign-in method: Google** only when the session includes a linked
     Google identity.
   - Removed linked-password and change-password controls.
   - Sign-out, offline copy, export/import and account deletion are unchanged.
4. **Configuration and deployment**
   - Google provider is enabled for hosted releases and required by
     `pnpm verify:hosted`.
   - Web client ID and Android client ID are registered in Supabase, with the
     web client ID first.
   - Public web client ID is injected into hosted/native builds through
     `GOOGLE_WEB_CLIENT_ID`; the client secret stays server-side in
     `supabase/functions/.env.local` and `.env.google.local`.
   - Local `supabase/config.jsonc` has a disabled-by-default Google block.
5. **Tests and checks**
   - Unit-test redirect/error messages and native error mapping.
   - Browser tests assert Google-only sign-in, no email/password/reset controls,
     Google authorize redirect, locked-session Google-only state and offline
     disabled behavior.
   - Account browser test covers signed-in settings, import/export,
     locked-session recovery and sign-out without any password UI, using a
     local magic-link session only as test setup.
   - Android build checks confirm Google Sign-In plugin registration and
     bytecode in the debug APK and release AAB.

## Remaining backend cleanup

The app UI is Google-only now. Supabase's email/password provider remains
enabled during the transition because existing accounts and rollback still use
those identities; no current UI exposes it.

1. **Now:** existing accounts are migrated by signing in with the matching
   Google email; new users sign in with Google only.
2. **Next:** verify the hosted web flow and physical Android flow with real
   Google credentials.
3. **Later:** after the migration window, disable password sign-up/sign-in in
   Supabase project configuration and retire legacy password identities. This
   is backend/owner work outside this repository change.

Do not force a password on Google users at any stage. Account deletion, export,
offline access and existing library data must keep working throughout.

## Effort

| Work item                                                    | Estimate      | Notes                                                                                                    |
| ------------------------------------------------------------ | ------------- | -------------------------------------------------------------------------------------------------------- |
| Google-only sign-in UI and locked-session handling           | 0.5 day       | Done: removed email/password, sign-up, reset and password-change UI                                      |
| Google-only account settings                                 | 0.25 day      | Done: shows Google basic profile/email method only                                                       |
| Local/hosted provider configuration and guarded apply script | 0.5 day       | Owner must create Google Cloud OAuth credentials                                                         |
| Automated web tests and verification updates                 | 0.5 day       | Done: mocked OAuth redirect and Google-only UI; live Google consent remains manual                       |
| Native Android Credential Manager integration                | 1 day         | Done: plugin, ID-token exchange, nonce, platform branch and error states                                 |
| Android OAuth client, SHA-1 fingerprints and device testing  | 1 day         | Owner setup and device test remain; debug and Play app-signing fingerprints                              |
| Documentation and release checklist                          | 0.25 day      | Includes Google Cloud console steps, Android setup, migration and rollback                               |
| **Total to Android-ready**                                   | **~3–4 days** | Implementation done; owner-side Google Cloud setup, brand verification and manual consent testing remain |
| Backend password-provider retirement (later)                 | 0.5–1 day     | Disable legacy email/password sign-in and credentials in Supabase after the migration window             |

## Improvements identified

- No password prompt or password-related account controls anywhere in the app.
- Native Android account picker instead of an embedded WebView.
- Per-attempt nonce on the native ID-token exchange.
- Friendly cancellation and error copy instead of reusing an expired-email-link
  message.
- Google button stays disabled offline and while a redirect is starting.
- Basic Google profile/email only; no Gmail, Drive or Contacts scopes.
- Later: use a popup/new-tab OAuth flow when a session is locked with unsaved
  drafts, so re-authentication does not reload the tab and clear drafts.
- Later: branded consent screen, Google One Tap and a custom Supabase Auth
  domain for trust.
- Later: rate-limit/audit visibility for OAuth sign-ins and alerting on repeated
  provider failures.

## Explicitly out of scope / extra

- **Merging different emails or manual account merge tools**: unsafe without a
  verified recovery flow; Supabase's same-email automatic linking is the only
  migration path provided.
- **Importing Gmail/Google profile data beyond basic identity**: only `openid`,
  email and profile are requested.
- **Google Cloud project creation and brand verification**: owner action outside
  the repository; verification can take several business days.
- **Disabling Supabase email/password on the server now**: legacy accounts and
  rollback still use those identities; retire them after the migration window.
- **iOS native Google sign-in**: there is no iOS target yet.
- **Passkeys, magic links, additional OAuth providers and 2FA**: separate auth
  roadmap items.

## Verification

Passed locally on 2026-12-22 and 2026-12-23:

- `pnpm test:domain` — auth redirect/error and native error-message helpers.
- `pnpm test:hosted` — Google-provider release gate and public Google web
  client ID validation.
- `pnpm test:hosted:browser` — Google-only sign-in, mocked Google authorize
  URL, redirect target, cancellation message and offline disabled state.
- `pnpm test:account` — Google-only signed-in settings, import/export,
  locked-session recovery and sign-out.
- `supabase config validate` — local config valid.
- `pnpm android:build` with Node 24 and JDK 21 — native unit test, debug APK and
  unsigned release AAB passed; `check-android.mjs` confirmed scanner and Google
  Sign-In plugin registration and bytecode in both packages.
- `pnpm quality-check` before each commit.

Required before an Android release (needs owner-created Google Cloud credentials):

1. On a physical Android device, sign in with Google using the native account
   picker and confirm the library loads.
2. Existing email/password Gmail user signs in with Google, confirms the same
   email and sees the same books, notes and covers under the original account.
3. New Google user signs in, sees the empty library, and is never asked to set
   a password.
4. Cancelling Google consent returns to Folio with the cancellation message;
   cover no-credential and Play Services error cases.
5. Sign out and sign in again on Android; the session and offline copy behave as
   they do for email users.
6. Rollback: disable the Google provider in Supabase or revert to the previous
   build; existing linked identities and legacy password logins remain intact.
