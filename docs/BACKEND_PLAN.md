# Backend implementation

Started 2026-12-17. Supabase was already selected in the project decision log.
The migration, 22 database tests, SQL lint and real HTTP/repository checks pass
against the local stack. The main UI now uses Supabase Auth and persistent library
storage; Storybook stays in-memory. No hosted project, production credentials or deployment added. See [integration evidence](progress/SUPABASE_INTEGRATION.md).

## Approach

1. **Private manual library (backend foundation complete):** migration, access
   tests, generated types and typed repository validated locally.
2. **Authentication and persistence (connected locally):** email/password sign-in,
   account creation, session restoration, token refresh, persistent reads/writes,
   conflict feedback and sign-out wired. Local password reset and change and same-account draft recovery verified. Hosted auth and SMTP remain open. Empty accounts contain zero books.
3. **Metadata lookup (implemented, live lookup verified):** authenticated server functions for Hardcover first, Google
   Books fallback and manual entry. Keep provider credentials server-side; add
   request limits, timeouts, source attribution and edition review. Do not send
   private notes or the entire library to metadata providers. Search, edition review,
   fallback and account request limits are now implemented; see
   [verification and setup](progress/METADATA_LOOKUP.md). Live provider requests and desktop save/reload are verified locally;
   provider-wide minute/day/burst quotas, responsive acceptance and sampled
   catalogue coverage are now verified locally. See
   [metadata closeout](progress/METADATA_HARDENING.md).
4. **Covers (implemented locally)** — [private Storage, provider links, verification and backup policy](progress/COVERS.md).
5. **Collection management (implemented locally)** — [archive, series wishes, CSV/JSON transfer, atomic import and recovery checks](progress/RECOVERY_AND_COLLECTION.md).
6. **Offline browsing (implemented locally)** — [app shell, per-account snapshots, sign-out and refresh](progress/OFFLINE_BROWSING.md).
7. **Discover and Reading Goal (implemented locally)** — [ranking, catalogue review, annual targets, private storage and tests](progress/DISCOVER_AND_GOALS.md).

Use Supabase Auth, PostgreSQL and its generated API for ordinary library CRUD.
Add server functions where secrets or provider orchestration require them; a
separate general-purpose API server is unnecessary for this first slice.

## First migration

`supabase/migrations/20261217000100_library.sql` implements one private logical
book record per user, matching the current manual-entry model. Ownership and
reading state remain independent. The series field describes a book. Migration 20261218000100 adds independent private series wishes. Drafts remain session-only for now.

Checks enforce ISBN checksum, title, progress, rating and date ordering. ISBN and
title/author uniqueness match the current UI rules; ISBN-10 and equivalent ISBN-13 now share a canonical duplicate identity
through migration 20261217000300. Existing equivalent rows abort the migration
for explicit review; no automatic merges. ADR-024 records the rules. Archived records retain their duplicate identity.

Row-level policies scope every CRUD operation to `auth.uid()`. Anonymous users
receive no table privileges. Authentication users are managed by Supabase, with
book deletion cascading when an account is deleted. Account deletion itself
requires a later authenticated server workflow. No automatic inventory seeding.

## UI integration contract

- Convert camelCase fields to snake_case at the repository boundary.
- Convert empty numeric/date/ISBN form strings to SQL `null`; convert nullable
  fields back to empty strings on read. Database numbers remain numbers.
- Keep database IDs, timestamps and version in repository results. Generate the
  types from the database rather than maintaining a second handwritten schema.
- Replace synchronous `saveBook`/`updateBook` with awaited repository calls and
  explicit loading/error states. Do not report success before a committed write.
- For updates, filter by both ID and last-seen `version`, returning the updated
  row. Zero returned rows means stale or unavailable: reload and ask the user to
  reconcile. The trigger increments version; it does not independently reject
  unconditional updates. Stale-write rejection is tested through HTTP and two UI tabs.
- Use the same version check for ownership undo to avoid overwriting newer edits.
- Map uniqueness errors to duplicate messages, constraint failures to form errors,
  and auth/network failures to actionable retry states.
- Clear books, drafts and any future private cache on sign-out/account changes.
- Read-only offline browsing is later work; block writes while disconnected.
- Only the public URL and publishable key belong in `VITE_` variables. Privileged
  keys and provider tokens stay in server configuration.

`src/backend/database.types.ts` is generated from the local public schema.
`src/backend/book-repository.ts` provides create, paginated list, version-checked
update/delete and archived filtering. Inject a publishable key and a callback
that retrieves the current Auth access token. The repository stores no session or
book cache. It surfaces database error codes and a `CONFLICT_OR_MISSING` error for
stale or unavailable rows. Network failures propagate to the caller. Pagination
uses offsets and stable ordering; callers must fetch subsequent pages rather than
treating the first 100 books as the complete library. The connected provider fetches
all pages; `book-mapper.ts` converts UI strings/nulls and numeric fields. Auth SDK
handles session restoration and refresh; UI mutations await committed writes.

## Local validation

Prerequisites: Supabase CLI and an accessible Docker-compatible container runtime.
Supabase CLI 3.6.0 installed through Homebrew; Docker access granted and verified.
The checked-in `config.jsonc` uses PostgreSQL 17, disables inventory seeding and
analytics, and configures Vite development redirects. Default local email/password
sign-up supports local development. Production auth/SMTP/redirect policy must be
configured for the hosted project before release.

From the repository root, once those prerequisites are available:

```sh
supabase start --exclude realtime,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
supabase db lint --schema public --fail-on warning
supabase test db
node --experimental-strip-types scripts/test-backend.mjs
node --experimental-strip-types scripts/test-covers.mjs
supabase gen types typescript --schema public > src/backend/database.types.ts
node_modules/.bin/biome format --write src/backend/database.types.ts
```

Run these from the repository root. Initial startup applies migrations. For an
existing local stack use `supabase migration up`. To verify a clean rebuild use
`supabase db reset` only when local data is disposable: it deletes local data.
The pgTAP suite runs inside a transaction and rolls back its
fictional users/books. It covers empty startup, owner insertion, normalization,
spoofed ownership, duplicates, invalid progress/ISBN, version increment, cross-user
read/update/delete isolation, denied anonymous reads, owner delete, archive/restore,
rating and date boundaries. SQL lint targets `public` to avoid pgTAP internals.

The HTTP script reads keys from local CLI status without logging or persisting
them, refuses non-loopback API targets, creates two temporary users and deletes
them in `finally` (cascading their books). It checks sign-up, empty inventory,
persisted reads, cross-user access, duplicates, stale updates, anonymous access,
repository CRUD, archive filtering, session changes, official SDK password sign-in/refresh/sign-out,
and UI-field round trips including zero progress and optional nulls. A forced process kill can
interrupt cleanup; use the disposable local database reset if that happens.

Verified 2026-12-17: clean local database reset, 22/22 SQL tests, no application
SQL lint warnings/errors, HTTP/repository checks, `tsc -b`, targeted backend ESLint
and Biome formatting. UI connection additionally passes whole-source ESLint,
application/Storybook builds and seven domain tests. Browser persistence, wishlist
undo, account switching, two-tab conflict retention and cross-tab sign-out were
checked. Remaining work includes all constraint boundaries, expiry/offline recovery,
hosted auth/SMTP and deployment verification.

Local services remain running: API `http://127.0.0.1:54321`, database port 54322,
test email UI `http://127.0.0.1:54324`. Storage is enabled. Start the metadata function separately for lookup. Studio and realtime are optional. Stop only this project's stack from this directory using
`supabase stop`; it preserves local data by default. Other projects are untouched.

References: [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security),
[database testing](https://supabase.com/docs/guides/database/testing).
