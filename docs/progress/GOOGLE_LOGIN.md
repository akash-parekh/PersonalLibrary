# Google login plan

Status: web flow implemented on `feat/google-login` (2026-12-22). Native Android
Google sign-in is the next release blocker; live Google consent requires hosted
credentials and owner verification.

## Goal

Make Google the primary way to sign in to Folio while keeping existing libraries
intact. Existing email/password users who sign in with a Google account using the
same verified email address keep their account automatically. New users can use
Google only. A Folio password is legacy, not something Google users should be
asked to create.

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
4. Google becomes another way into the same account. The existing password stays
   until password sign-in is retired later.

No application-level copy, merge or email-lookup script is needed. Building one
would be an account-takeover risk. Automatic linking only works when the emails
match exactly and the existing account email is verified, which is why hosted
email confirmation must stay enabled. A different Google email or an unlinked
alias cannot be migrated automatically and needs a deliberate, verified account
recovery process (out of scope here).

## Implementation plan

1. **Web sign-in flow (implemented)**
   - Add a **Continue with Google** action to the sign-in and sign-up view.
   - Use `supabase.auth.signInWithOAuth({ provider: "google" })` with the same
     site redirect URL as the email flows.
   - Keep the action unavailable offline, show a pending state during redirect,
     and distinguish OAuth cancellation/failure messages from expired email-link
     messages.
   - Do not use the web redirect inside the Android WebView; Google rejects
     embedded WebViews.
2. **Native Android Google sign-in (required next)**
   - Add `@capawesome/capacitor-google-sign-in`, which supports Capacitor 9 and
     uses Android Credential Manager.
   - Initialize it with the **web** Google client ID, call `signIn()` on Android
     and exchange the returned ID token with
     `supabase.auth.signInWithIdToken({ provider: "google", token })`.
   - Create an Android OAuth client for `app.folio.personallibrary` with the
     debug and Play app-signing SHA-1 fingerprints. Register the web and Android
     client IDs in the Supabase Google provider.
   - Handle cancellation, no-credential and Play Services errors without falling
     back to an embedded browser.
   - Keep the existing web OAuth flow for browsers.
3. **Provider-aware account settings (implemented)**
   - Expose linked sign-in providers through the auth context.
   - Show the linked sign-in methods in Settings without exposing tokens.
   - Keep **Change password** only for accounts with an email/password identity.
   - Do not prompt Google-only users to create a password. They sign in with
     Google and have no separate Folio password.
4. **Configuration and deployment**
   - Add a disabled-by-default Google provider block to local Supabase config,
     with environment-substituted credentials for local testing.
   - Add a guarded `.env.google.local` plan/apply script that changes only the
     hosted `auth.external.google` block.
   - Add the public web Google client ID to the native/hosted build so Android
     can initialize Credential Manager. This is a public identifier, never the
     client secret.
   - Require Google to be enabled in hosted release verification.
   - Document Google Cloud OAuth client setup, redirect URIs, Android SHA-1
     fingerprints, local testing and rollback.
5. **Tests and checks**
   - Unit-test redirect error parsing and provider detection.
   - Extend hosted browser checks to assert the Google authorize URL and
     redirect target, plus the offline state.
   - Build and verify the Android APK/AAB with the Google plugin, then test the
     native account picker on a physical device.
   - Re-run existing account, hosted, domain, lint, type and build checks.

## Moving users to Google

Password is transitional. The sequence should be:

1. **Now:** web and Android both support Google; existing password users keep
   password access and are linked automatically when they use Google.
2. **Next:** make Google the default and most prominent action on sign-up; keep
   password available for existing users.
3. **Later:** stop offering new password sign-ups, prompt remaining password
   users to link Google, and keep recovery available during the migration
   window.
4. **Finally:** disable password sign-in and remove password UI after the
   migration window, once account recovery and support processes are ready.

Do not force a password on Google users at any stage. Account deletion, export,
recovery and offline access must keep working throughout.

## Effort

| Work item                                                    | Estimate      | Notes                                                                                                           |
| ------------------------------------------------------------ | ------------- | --------------------------------------------------------------------------------------------------------------- |
| Web sign-in button, redirect and error handling              | 0.5 day       | Done                                                                                                            |
| Provider-aware settings without a password prompt            | 0.25 day      | Done                                                                                                            |
| Local/hosted provider configuration and guarded apply script | 0.5 day       | Owner must create Google Cloud OAuth credentials                                                                |
| Automated web tests and verification updates                 | 0.5 day       | Mocked OAuth redirect in browser; live Google consent remains manual                                            |
| Native Android Credential Manager integration                | 1 day         | Plugin, ID-token exchange, platform branch and error states                                                     |
| Android OAuth client, SHA-1 fingerprints and device testing  | 1 day         | Debug and Play app-signing fingerprints; physical-device test                                                   |
| Documentation and release checklist                          | 0.25 day      | Includes Google Cloud console steps, Android setup and rollback                                                 |
| **Total to Android-ready**                                   | **~3–4 days** | Plus owner-side Google Cloud setup, brand verification and manual consent testing                               |
| Password retirement migration (later)                        | 1–2 days      | Disable new password sign-ups, prompt existing users, then remove password sign-in after a supported transition |

## Improvements identified

- No password prompt for Google-only accounts; password stays a legacy option
  for existing users only.
- Native Android account picker instead of an embedded WebView.
- Show linked sign-in methods in Settings so users understand which methods work.
- Add friendly cancellation/error copy instead of reusing the expired email-link
  message.
- Keep the Google button disabled offline and prevent duplicate clicks while the
  redirect is starting.
- Later: add nonce verification to the native ID-token flow.
- Later: show account-linking status and allow unlinking a provider after
  confirming another method exists.
- Later: use a popup/new-tab OAuth flow when a session is locked with unsaved
  drafts, so a Google re-authentication does not reload the tab and clear drafts.
- Later: consider Google One Tap / personalized button, branded consent screen
  and a custom Supabase Auth domain for trust.
- Later: add rate-limit/audit visibility for OAuth sign-ins and alerting on
  repeated provider failures.

## Explicitly out of scope / extra

- **Merging different emails or manual account merge tools**: unsafe without a
  verified recovery flow; Supabase's same-email automatic linking is the only
  migration path provided.
- **Importing Gmail/Google profile data beyond basic identity**: no Gmail,
  Drive or Contacts scopes are requested; only `openid`, email and profile.
- **Google Cloud project creation and brand verification**: owner action outside
  the repository; verification can take several business days.
- **iOS native Google sign-in**: there is no iOS target yet; revisit when one is
  added.
- **Passkeys, magic links, additional OAuth providers and 2FA**: separate auth
  roadmap items.

## Verification

Passed locally on 2026-12-22:

- `pnpm test:domain` — 14 tests, including auth redirect/error/provider helpers.
- `pnpm test:hosted` — 4 tests, including Google-provider release gate.
- `pnpm test:hosted:browser` — mocked Google authorize URL, redirect target,
  cancellation message and offline disabled state.
- `pnpm test:account` — existing account, password change, import/export and
  recovery flows unchanged.
- `supabase config validate` — local config valid.
- `pnpm quality-check` before each commit.

Required before an Android release:

1. Build the Android APK/AAB with the Google plugin and run `pnpm android:verify`.
2. On a physical Android device, sign in with Google using the native account
   picker and confirm the library loads.
3. Existing email/password Gmail user chooses **Continue with Google**, confirms
   the same email and sees the same books, notes and covers under the same
   account.
4. New Google user signs in, sees the empty library, and is **not** asked to set
   a password.
5. Cancelling Google consent returns to Folio with the cancellation message.
6. Sign out and sign in again on Android; the session and offline copy behave as
   they do for email users.
7. Rollback: disable the Google provider in Supabase or revert to the previous
   build; existing linked identities and password logins remain intact.
