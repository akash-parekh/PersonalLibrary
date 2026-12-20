# Read-only offline browsing

Verified locally on 2026-12-18 with the production build, Chrome and local Supabase.

## Using it

Open Folio online, sign in and check **Settings → Connection and offline access**.
Wait for “Offline browsing is ready on this device.” Use the same browser profile
and origin offline. You can reopen the library or a bookmarked book, read notes,
search, filter, browse the archive and view book and series wishes. The last sync
time tells you how old the copy is. Viewed covers can be cached in IndexedDB on web and Android. The cache keeps up to 100 images of up to 5 MB each and clears on account change or sign-out. Provider images require permission for cross-origin downloads.

Folio needs a restorable Supabase session. If the session requires renewal,
reconnect and sign in again. A first visit also needs a connection. Browser
storage can be blocked, cleared or evicted. Keep separate backups.

Private notes are included in browser storage without application-level
encryption. Use a trusted device. Sign out before sharing it. Offline sign-out
removes the local session and copy. Server revocation may fail without a
connection. If removal cannot be confirmed, clear site data on the device.

## Data lifecycle

- Vite emits a versioned service worker for the production build. Its allowlist
  contains the HTML entry and built assets, including lazy routes and fonts.
  It stores no API responses, authentication requests or cover images. The next
  worker replaces the previous shell after old clients close. Serve from the
  origin root using HTTPS or loopback and route app navigations to index.html.
- IndexedDB holds one versioned snapshot per Supabase project on the origin.
  The account identifier must match on read and write. Account changes replace
  the previous entry and sign-out clears it. A transaction checks ownership
  before writing, including delayed writes from another tab. Drafts, file
  selections and session credentials are excluded from the snapshot.
- Startup, reconnection and **Refresh collection** fetch active books, archived
  books and series wishes in pages. A failed page preserves the previous
  snapshot. Editing stays paused until a successful refresh. Each successful
  book save updates the copy. Collection operations trigger a full refresh.
  In-memory book drafts retain their original versions for conflict detection.
  Reloading the tab discards drafts.
- No offline write queue or Realtime subscription is needed for this scope.
  Refresh manually to see edits from another device while continuously online.
  The paginated reads are separate requests. Concurrent changes may require
  another refresh.

## Verification

Run the local stack, build with local Supabase settings and serve the production
preview on 127.0.0.1 port 4173. Run `pnpm test:offline` with Chrome and Playwright
available. The browser harness accepts `PLAYWRIGHT_MODULE` for an external
Playwright ESM entry and optional `AXE_PATH` for axe.min.js. It creates two
temporary local accounts and removes them afterward.

Chrome verified offline deep links, private notes, archive and series browsing,
disabled changes, recovery from an interrupted refresh, server updates,
draft retention, cached saves, public asset allowlisting, cross-tab sign-out,
second-account isolation, blocked IndexedDB, missing-copy recovery and retry.
Settings and offline book details passed axe at 320 CSS pixels. All 30 domain,
metadata and portability tests, TypeScript, ESLint and both production and
Storybook builds passed. Vite still warns about the main bundle size.
Hosted, Android and spoken screen-reader checks remain open.
