# Recovery and collection management

Verified on 2026-12-18 against local Supabase. The connected app uses migration
`20261218000100_collection.sql`. Storybook keeps its in-memory preview.

## Account recovery

- Request a reset link from **Forgot password?**. Local delivery uses [Mailpit](http://127.0.0.1:54324). Open the link in a new tab and choose a new password.
- **Settings → Privacy and account** verifies the current password before changing it. The local Auth configuration also enables `require_current_password`. For hosted release configure the site URL, redirect origins, current-password requirement and SMTP, then retest delivery and expiry.
- After a lost session or a rejected book request, the app hides private views. Signing in again with the same account resumes book drafts, including selected files and the original edit version. Review and retry the save. A different account gets a separate library.
- Offline, loaded books remain readable and changes pause. Keep this tab open. Reload, intentional sign-out, and account switches clear in-memory drafts. File import previews and password fields must be re-entered after a session interruption. Offline cold start is step 6.

## Collection controls

- **Book details → Archive book** hides the book from active views. **Library → Archive** restores it. Existing notes, ownership, covers, reading state and duplicate protection survive archiving.
- **Wishlist → Series wishes** tracks whole series independently of book entries. Add a title, change High/Normal/Low priority or confirm removal. Each series card shows matching books and reading progress from active library records; open it to review the series, update priority, remove it, add a book with the series prefilled or find editions in Discover. Matching books update automatically when their Series field or reading status changes.
- **Settings → Your data** exports the loaded collection, including archived books, series wishes and private notes. Keep these plaintext files private. Exports omit account IDs, internal versions and timestamps, cover files and links, metadata source snapshots and drafts. A full backup also needs [database and Storage snapshots](COVERS.md).

## File format

Export a template or start with a UTF-8 CSV such as

```csv
kind,title,priority
book,"A title, with a comma",Normal
series,Example series,High
```

JSON uses an array of objects with the same text fields.

```json
[
	{
		"title": "Example book",
		"progress": "0",
		"progressUnit": "pages",
		"archived": "false"
	},
	{ "kind": "series", "title": "Example series", "priority": "High" }
]
```

A title is required. Omitted fields use manual-entry defaults. Books accept
`title`, `author`, `isbn`, `genre`, `series`, `ownership`, `reading`, `priority`,
`progress`, `progressUnit`, `totalPages`, `rating`, `notes`, `started`, `finished` and
`archived`. Use YYYY-MM-DD dates and the exact option names in Folio. Use
`pages` or `percent` for progress units and `true` or `false` for archive state.
CSV quotes embedded commas, quotes and newlines. Folio prefixes formula-like cells
and leading apostrophes with an apostrophe and reverses that escape on import.
Use JSON to avoid spreadsheet conversions of ISBNs, dates and notes.

Review records before importing. Correct errors in the file and select it again.
Checks include the current library, archive and earlier rows, equivalent ISBNs,
title and author, matching bare titles and series titles. Imports only insert.
The database applies the batch under the signed-in user's row policies in one
transaction. A rejected row rolls back the batch. If a response is lost, reload
and check the collection before retrying. There is no post-commit batch undo.

## Local evidence

- Chrome exercised reset email delivery and link redemption, password mismatch, incorrect and correct current passwords, offline controls, an injected HTTP 401 during save, same-account draft recovery, retry and sign-out. Responsive checks covered 320 and 1366 CSS pixels.
- Chrome exercised series creation, reprioritization and removal, duplicate blocking, cancel, mixed import, both downloads and re-review, archive and restore. Representative auth and collection screens passed axe with zero violations. Temporary test accounts were deleted.
- `pnpm test:portability` covers both formats, multiline quoting, formula escaping, validation and duplicates. `pnpm test:backend` checks a mixed insert, third-row duplicate rollback of both kinds, cross-account denial and anonymous denial. All 49 database assertions and SQL lint passed.
- TypeScript, ESLint, application and Storybook builds passed. Vite still warns about a main bundle over 500 kB. Hosted, physical Android and spoken screen-reader acceptance remain open.
