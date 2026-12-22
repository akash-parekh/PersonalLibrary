# Google login plan

Status: implemented on `feat/google-login` (2026-12-22); live Google consent
requires hosted credentials and owner verification

## Goal

Add **Continue with Google** to Folio's sign-in and sign-up screen using Supabase
Auth's Google OAuth provider. Existing email/password users who sign in with a
Google account using the same verified email address should keep their existing
account and library without a separate data migration.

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
4. The user can continue using either Google or their existing password.

No application-level copy, merge or email-lookup script is needed. Building one
would be an account-takeover risk. Automatic linking only works when the emails
match exactly and the existing account email is verified, which is why hosted
email confirmation must stay enabled. A different Google email or an unlinked
alias cannot be migrated automatically and needs a deliberate, verified account
recovery process (out of scope here).

## Implementation plan

1. **Client sign-in flow**
   - Add a **Continue with Google** action to the sign-in and sign-up view.
   - Use `supabase.auth.signInWithOAuth({ provider: "google" })` with the same
     site redirect URL as the email flows.
   - Keep the action unavailable offline, show a pending state during redirect,
     and distinguish OAuth cancellation/failure messages from expired email-link
     messages.
   - Hide the web redirect flow inside the native Android shell; embedded
     WebViews are rejected by Google and native sign-in needs a separate flow.
2. **Provider-aware account settings**
   - Expose linked sign-in providers through the auth context.
   - Keep **Change password** for accounts with an email/password identity.
   - Offer **Set password** without a current-password field for Google-only
     accounts, so they can also sign in on Android or another browser.
   - Show the linked sign-in methods in Settings without exposing tokens.
3. **Configuration and deployment**
   - Add a disabled-by-default Google provider block to local Supabase config,
     with environment-substituted credentials for local testing.
   - Add a guarded `.env.google.local` plan/apply script that changes only the
     hosted `auth.external.google` block.
   - Require Google to be enabled in hosted release verification.
   - Document Google Cloud OAuth client setup, redirect URIs, local testing and
     rollback.
4. **Tests and checks**
   - Unit-test redirect error parsing and provider detection.
   - Extend hosted browser checks to assert the Google authorize URL and
     redirect target, plus the offline state.
   - Re-run existing account, hosted, domain, lint, type and build checks.

## Effort

| Work item                                                    | Estimate    | Notes                                                                                                           |
| ------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------- |
| Web sign-in button, redirect and error handling              | 0.5 day     | Browser flow only                                                                                               |
| Provider-aware settings and set-password flow                | 0.25 day    | Avoids broken current-password form for Google-only users                                                       |
| Local/hosted provider configuration and guarded apply script | 0.5 day     | Owner must create Google Cloud OAuth credentials                                                                |
| Automated tests and verification updates                     | 0.5 day     | Mocked OAuth redirect in browser; live Google consent remains manual                                            |
| Documentation and release checklist                          | 0.25 day    | Includes Google Cloud console steps and rollback                                                                |
| **Total web release**                                        | **~2 days** | Plus owner-side Google Cloud setup and a manual consent test                                                    |
| Android native Google sign-in (separate follow-up)           | 1–2 days    | Needs Credential Manager or external-browser + deep-link flow, Android OAuth client and physical-device testing |

## Improvements identified

- Add **Set password** for Google-only accounts (implemented here) so users are
  not locked out of password-only clients such as the Android shell.
- Show linked sign-in methods in Settings so users understand which methods work.
- Add friendly cancellation/error copy instead of reusing the expired email-link
  message.
- Keep the Google button disabled offline and prevent duplicate clicks while the
  redirect is starting.
- Later: show account-linking status and allow unlinking a provider after
  confirming another method exists.
- Later: use a popup/new-tab OAuth flow when a session is locked with unsaved
  drafts, so a Google re-authentication does not reload the tab and clear drafts.
- Later: consider Google One Tap / personalized button, branded consent screen
  and a custom Supabase Auth domain for trust.
- Later: add rate-limit/audit visibility for OAuth sign-ins and alerting on
  repeated provider failures.

## Explicitly out of scope / extra

- **Android native Google Sign-In**: the current Android app is a Capacitor
  WebView, where Google rejects embedded OAuth. The web button is hidden on
  native until a native Credential Manager flow (or external browser + app deep
  link) is implemented and tested on a device.
- **Merging different emails or manual account merge tools**: unsafe without a
  verified recovery flow; Supabase's same-email automatic linking is the only
  migration path provided.
- **Importing Gmail/Google profile data beyond basic identity**: no Gmail,
  Drive or Contacts scopes are requested; only `openid`, email and profile.
- **Google Cloud project creation and brand verification**: owner action outside
  the repository; verification can take several business days.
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

Manual checks still required once hosted Google credentials exist:

1. Existing email/password Gmail user chooses **Continue with Google**, confirms
   the same email and sees the same books, notes and covers under the same
   account.
2. New Google user signs in, sees the empty library, sets a password from
   Settings and signs in with email/password.
3. Cancelling Google consent returns to Folio with the cancellation message.
4. Android shell hides the web Google button; a Google-only web user can set a
   password and then sign in on Android.
5. Rollback: disable the Google provider in Supabase or revert to the previous
   web build; existing linked identities and password logins remain intact.
