# Folio hosted release

[Latest V31 release and verification](WEB_ANDROID_RELEASE_V31.md) covers the five design phases. Earlier test records follow.

**Deployed for restricted testing on 2026-12-19.** [Open Folio](https://akash-parekh.github.io/PersonalLibrary/) or [manage Supabase](https://supabase.com/dashboard/project/vfqwqoinkfvsjcjbvfnk). The project belongs to ParekhOrg in Mumbai. Supabase Auth uses Brevo SMTP.

## Hosted evidence

- All eight migrations applied. A second dry run found none pending. Supabase reported no remaining declared configuration differences. The exact Pages URL is the site and redirect target. Confirmation, an eight-character minimum and current-password checks are enabled.
- Both provider secrets were configured server-side and the metadata function deployed. Anonymous requests were denied for six tables and the function. Two authenticated test users verified private books, wishes, goals and covers, recovery and a live Hardcover result. A subsequent authenticated fallback query returned 10 Google Books results. JSON and CSV exports were restored to a separate disposable account with active and archived books, Unicode notes and a series wish. Re-export matched each original and repeated imports were rejected without altering the data.

## 2026-12-20 follow-up — not yet redeployed to hosted

Design-review blockers M9 (Delete account) and m5 (edition language) are implemented and verified locally. `delete-account` is a new authenticated service-role Edge Function that verifies the caller, deletes the Auth user (database rows cascade) and best-effort clears that user's private `book-covers` objects. `deploy-backend.mjs` now deploys both `metadata-lookup` and `delete-account`, and `verify-hosted.mjs` rejects anonymous calls to both. Local evidence: `pnpm test:delete-account` (5 unit tests), `test:delete-account:browser` (offline/confirm/error/cancel/permanent delete and cleanup), `test:metadata` (20 tests, including language mapping), and the account/offline browser suites. The hosted project still runs the 2026-12-19 deployment until `pnpm deploy:backend apply PROJECT_REF`, `pnpm verify:hosted` and `pnpm test:hosted` are run with the owner's credentials.

- GitHub Pages serves the static branch `gh-pages` at revision `060028c6a9dbc40b415686244c3a28902443f9275602b20e5ebc491776be2a49` with HTTPS enforced. The deployed entry points, dynamic fallback and service worker matched local output. The source worktree was not published.
- Chrome followed Supabase-generated signup and recovery links, saved a book, reloaded it offline, changed the password and signed in from a fresh context. No email was sent. A read-only query confirmed zero test accounts and test books and a private cover bucket.
- Hosted debug APK and unsigned AAB passed native tests and packaged asset checks. [Checksums](../../artifacts/android/hosted/SHA256SUMS) verified. The hosted APK also passed [physical Android testing](ANDROID_DELIVERY.md). Local task 8 builds remain separate.

[Backups and monitoring](BACKUPS_AND_MONITORING.md) are active on the owner’s Mac. Complete spoken TalkBack and release signing checks before broader release. See the email verification record below.

## Email verification

The hosted Auth audit verified email sign-up, required confirmation and the Pages redirect. On 2026-12-19, before Folio moved to Google-only sign-in, the tester received the built-in sender’s signup email and followed the link to Folio. A read-only Supabase check confirmed the account and a successful sign-in. After switching to Brevo SMTP, the configuration matched the intended relay, port 587, sender name Folio, verified sender address and SMTP login. The Auth audit confirmed SMTP was enabled and no declared Pages settings changed. Supabase accepted one password recovery request. The tester confirmed delivery to the Gmail inbox and opened Folio’s then-current “Choose a new password” screen. The test ended at that screen. Keep test addresses and action links out of the release log.

Run `node scripts/verify-email.mjs` for a read-only audit. Add `--require-smtp` to fail if custom SMTP is disabled. This checks configuration only. The current Folio app has no password sign-up or recovery screens; email templates now serve only legacy Supabase links during the transition. Google sign-in does not send SMTP email.

## Brevo configuration

Use [Brevo SMTP](https://app.brevo.com/settings/keys/smtp) and a verified sender. Keep the following values in the ignored root file `.env.smtp.local` with permissions `0600`. Never put an SMTP key in web or Android configuration.

- `BREVO_SMTP_LOGIN` is the Login shown on the SMTP tab.
- `BREVO_SMTP_KEY` is the dedicated Folio SMTP key.
- `BREVO_SENDER_EMAIL` is the verified From address.

Run `node scripts/configure-brevo.mjs plan` to inspect the changed field names. Check the project reference against the dashboard before running `node scripts/configure-brevo.mjs apply PROJECT_REF`. This uses the [Brevo relay](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP) on port 587, sender name Folio and an isolated Supabase configuration containing only SMTP settings. It passes the key to the CLI in memory. Configuration updates do not require a new web or Android build.

Check `node scripts/verify-email.mjs --require-smtp`, request a recovery email for an authorized test address and confirm the inbox and Folio password screen. Check Brevo transactional logs for bounces or rejections. If sending fails and the provider is unavailable, disable custom SMTP in the Supabase dashboard to restore restricted team delivery.

## Select the target

Use Node 24, the project pnpm version and Supabase CLI 3.6.0. Run `supabase login` locally. Confirm the project name, reference, organization and region in the dashboard. Use a dedicated HTTPS origin where possible. Apps on the same origin can access the same browser storage even when served under different paths.

Create an ignored `.env.hosted.local` at the repository root with these three required fields and, for the Android build, the public Google web client ID. Replace the example values. The site must end with a slash and include the deployment path.

```dotenv
PROJECT_REF=<20-character-project-reference>
PUBLISHABLE_KEY=<sb_publishable_key_from_that_project>
SITE_URL=https://akash-parekh.github.io/PersonalLibrary/
GOOGLE_WEB_CLIENT_ID=<public web client id>
```

The hosted build derives the API URL from the reference. It ignores the development environment files. Only the site URL, public API endpoint, publishable key and public Google web client ID go into the client. Keep provider credentials in the ignored `supabase/functions/.env.local`. Keep database passwords, management tokens, SMTP credentials and privileged keys out of both client files and chat.

## Configure Auth

Use the isolated [Pages Auth configuration](../../deploy/pages/supabase/config.jsonc). Review `supabase config diff --workdir deploy/pages --remote=PROJECT_REF` before applying `supabase config push --workdir deploy/pages --remote=PROJECT_REF`. Check for unrelated changes and stop if any appear.

1. Google is Folio’s only app sign-in method and requests only basic profile and email information. Keep email/password enabled in Supabase only as a legacy transition and rollback path for existing accounts; require confirmation and retain the existing password policy so automatic linking remains safe. Disable anonymous sign-in.
2. Set the Site URL and exact allowed redirect to `SITE_URL`. Remove unused wildcard and development redirects. Email templates serve legacy Supabase links during the transition; the current app has no password sign-up or recovery screen. Android uses native Google Sign-In and web uses the Google OAuth redirect.
3. For restricted testing, the [built-in sender](https://supabase.com/docs/guides/auth/auth-smtp) only delivers to organization team members. Brevo is configured separately using the procedure above. Review email rate limits and test delivery before wider distribution. Follow the [redirect guide](https://supabase.com/docs/guides/auth/redirect-urls).
4. Keep `supabase/config.jsonc` local. Pushing it would introduce development redirects and disable email confirmation.

## Google login

Google is Folio's only sign-in method and requests only basic profile and email
information. It uses Supabase's Google OAuth provider on web and native Android
Credential Manager in the app. Existing email/password users who sign in with
the same verified Google email keep their original user ID and library through
Supabase automatic identity linking. Keep email confirmation enabled so only
verified emails can be linked. Never build a separate email-matching merge path
for different addresses.

1. In Google Cloud, create a **Web application** OAuth client. Add the authorized
   JavaScript origin `https://akash-parekh.github.io` and the authorized redirect
   URI `https://PROJECT_REF.supabase.co/auth/v1/callback`, replacing
   `PROJECT_REF` with the hosted project reference. Configure the OAuth consent
   screen and request only `openid`, email and profile scopes.
2. Create an **Android** OAuth client in the same Google Cloud project. Use the
   package name `app.folio.personallibrary` and add the SHA-1 fingerprint of the
   debug keystore and of the Play app-signing key. A missing fingerprint is the
   usual cause of a failed native sign-in. The Android client ID is not secret,
   but it must exist and match the installed app.
3. Create an ignored `.env.google.local` at the repository root with permissions
   `0600` containing:

   ```dotenv
   GOOGLE_CLIENT_ID=<web client id>
   GOOGLE_CLIENT_SECRET=<web client secret>
   GOOGLE_ANDROID_CLIENT_ID=<android client id>
   ```

4. Run `node scripts/configure-google.mjs plan`, review the reported field names,
   then run `node scripts/configure-google.mjs apply PROJECT_REF`. The script only
   changes `auth.external.google`, passes the secret in memory and never logs it.
   The Supabase client ID list keeps the web client first and appends the Android
   client. Do not put the client secret in a `VITE_` variable, `deploy/pages`
   config, Android build or commit.
5. Add the public web client ID to `.env.hosted.local` as
   `GOOGLE_WEB_CLIENT_ID=<web client id>` so the native build can initialize
   Credential Manager. This is public and is injected as
   `VITE_GOOGLE_WEB_CLIENT_ID`; never add the secret there.
6. `pnpm verify:hosted` requires the Google provider to be enabled. After
   deploying the web build, test live consent with an existing email/password
   account to confirm the same books remain and no password prompt appears,
   then test a new Google account and confirm it goes straight into the library
   without password setup. Build and test the Android app with the native
   Credential Manager flow before an Android release. Google rejects OAuth
   inside Android WebViews, so the web redirect must not be used there.

For local testing, add `http://127.0.0.1:5173` and
`http://127.0.0.1:54321/auth/v1/callback` to the local Google client, enable the
Google block in `supabase/config.jsonc` with the local client ID, set
`SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET`, and restart the local stack.
Keep those local edits out of commits.

## Deploy and verify

1. Check the database backup and [private cover restore procedure](COVERS.md) before modifying an existing project. Run `pnpm deploy:backend plan`. Inspect the remote reference, migration history and proposed SQL. A fresh project should have eight pending migrations. Stop on unexpected history or existing tables.
2. Run `pnpm deploy:backend apply PROJECT_REF`, replacing the last argument with the actual reference. This applies migrations, sets the two provider secrets and deploys `metadata-lookup` and `delete-account`. Each command targets the same explicit remote. The sequence stops on failure and does not automatically roll back earlier commands. Check the last completed step before retrying.
3. Run `pnpm test:hosted` and `pnpm deploy:pages`. This checks the backend, builds the site, validates the output and pushes just the compiled assets and route files to the public `gh-pages` branch. In GitHub Pages select the root of that branch and enforce HTTPS. Static routes use directory indexes. Dynamic book URLs load the app via GitHub’s [custom 404 page](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site) on the first visit, so the initial HTTP status for these deep links is 404. Keep the previous branch revision available for rollback.
4. Run `pnpm verify:hosted`. It checks email and Google provider settings, anonymous permission denials, unauthenticated function rejection and direct web routes. It creates no accounts and sends no email.
5. Run `node scripts/verify-isolation.mjs PROJECT_REF` for disposable hosted accounts. This uses an admin key in memory, exercises cross-account read and delete restrictions, uploads and removes a private test cover, verifies backend recovery tokens without sending email and runs one authenticated ISBN search. Add `--extended` after the reference with Node 24 to include CSV and JSON restoration and up to three fallback queries. Check cleanup output. With two designated test accounts, verify legacy backend confirmation, reset, session expiry and isolation; password and recovery screens are no longer part of the app UI. Verify Google sign-in separately on web and a physical Android device. Verify lookup with a signed-in user, then add a book, private notes, a private cover, a wish and a goal. Confirm the second user cannot read or change those records or download the cover using the first user's object path. Verify offline sign-out, account switching, reconnect, export and restore. Remove test data. Keep the existing local-only destructive tests pointed at loopback.
6. Run [provider usage](../../supabase/ops/provider-usage.sql) as an administrator. The report flags 80% of rolling minute or day budgets. It measures reserved calls. Compare with provider dashboards and monitor function 401, 429 and 5xx rates. Half-hourly checks and Brevo alerts are active while the Mac job is running.
7. After hosted acceptance, run `pnpm android:hosted` with the Android toolchain. This replaces local `dist/`, syncs Capacitor and verifies the debug APK and unsigned release bundle, including native Google Sign-In registration. Retain the provisional ID `app.folio.personallibrary` until confirmed. Verify Google sign-in on a physical device before signing. Existing task 8 artifacts remain local builds.

If a release fails, restore the previous web and function versions, assess database compatibility and plan a corrective migration. Never reset a hosted database to recover a deployment.

## Local rehearsal

- The hosted browser test uses synthetic settings and intercepted Auth calls. It verifies Google-only sign-in, the Google authorize redirect target and offline navigation under `/PersonalLibrary/`. Run `pnpm test:hosted:browser` with Chrome and Playwright available, or set `PLAYWRIGHT_MODULE` to its module path.
- Local Supabase passed anonymous checks for all six tables and the function, with local autoconfirm expected. The administrator report returned both providers.
- The two-account CLI test covers private cover isolation, backend recovery tokens, live Hardcover lookup and fixture cleanup. Earlier local Mailpit recovery, password changes, draft recovery and offline account-isolation runs predate the Google-only UI; the current account browser test covers Google-only sign-in, settings, import/export, locked-session recovery and sign-out. See the hosted evidence above for the subsequent release checks.
