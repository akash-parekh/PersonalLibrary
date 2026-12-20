# Supabase UI integration — 2026-12-17

## Review and changes

Reviewed ADR-023, updated UI flows, the in-memory provider, settings, Storybook,
backend migration and repository before connecting the app. The main gaps were
synchronous writes/navigation, session-only notices and unversioned ownership undo.

The main App now requires Supabase configuration and an authenticated session.
Missing configuration produces a setup screen, rather than silently using memory.
The official `@supabase/supabase-js` client restores/persists sessions and refreshes
tokens. Email/password sign-in and account creation are available; confirmation
instructions appear when the server requires confirmation. Settings provides
sign-out and draft-discard confirmation. Local public URL/key were added to ignored
`.env.local`; no privileged keys were placed in application configuration.

An account-keyed connected provider loads every 100-row page before showing library
screens. It maps form strings to PostgreSQL nulls/numbers and back, preserving zero
progress. Saves are awaited before navigation or success/undo feedback. Form controls
and mutation actions are disabled while saving. Server errors retain the draft.
Updates and ownership undo filter on the expected version. Drafts retain their
original version across route changes, and conflicting edits offer an explicit
confirmed discard/reload/review action. This avoids silently rebasing an old draft.

Account changes unmount private state. Repository token resolution verifies that the
current session belongs to the provider's account. In-flight load results are
ignored after unmount or superseding requests. Already loaded data can be browsed
offline, but no durable offline book cache or realtime subscription is implemented.

Storybook continues to use the isolated memory provider; fictional story fixtures
never reach Supabase. Shared notices/settings distinguish preview and persistent
modes. Storybook seeding accommodates asynchronous save signatures.

## Verification

- 22/22 transactional SQL tests pass.
- HTTP/repository tests pass, including duplicates, row isolation, version conflicts,
  anonymous denial, archive filtering and cleanup.
- Official SDK password sign-in, explicit token refresh, local sign-out and cleared
  session pass against local Supabase.
- UI-field database round trip passes for zero progress, empty optional values,
  rating and dates.
- Seven existing domain tests pass.
- Whole-source ESLint, TypeScript, Biome on changed files, application build and
  Storybook build pass.
- Browser: local sign-in; zero initial inventory; add a book with blank optional
  metadata, zero progress and fictional notes; reload its direct detail URL and
  confirm stored values.
- Browser: Wishlist mark-owned and undo, preserving reading state; Settings sign-out;
  second-account Library has zero books; first account retains its book.
- Browser: two tabs edit the same saved version; the first committed change succeeds,
  the stale save fails and its draft stays visible. Cross-tab sign-out removes both
  private views, including the unsaved draft.
- Disposable browser users/books removed after verification; HTTP test users are
  cleaned up in `finally`. No real library data used.

Build warnings: application entry is approximately 512 kB minified (151 kB gzip)
after adding the SDK; Storybook retains large-chunk and no-MDX warnings. These are
non-failing and remain candidates for a later bundle split.

## Remaining scope

The connection currently targets local Supabase, not a hosted project. Hosted
migration application, URL/key configuration, redirect allowlists, SMTP/email
confirmation policy and deployment still need their environment-specific setup.
Password recovery/change, OAuth, account deletion, full expiry/offline recovery,
auth accessibility/responsive acceptance, persistent offline cache, realtime sync,
metadata lookup and cover storage are not included in this connection slice.

A final browser pass also verified a draft survives leaving/reopening the editor,
rejects a save after another tab commits a newer version, and offers the explicit
recovery action. Dismissing its confirmation kept the draft; accepting it reloaded
the latest saved version, cleared the draft and removed the error banner. Signed
out and removed this additional disposable account/book afterward.
