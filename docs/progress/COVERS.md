# Book covers · 2026-12-18

## What gets saved

Choose an edition in Add or Edit and optionally select its cover. The checkbox starts unchecked, even on refresh. A linked cover retains its own provider, edition or volume ID, source link and HTTPS image URL when metadata changes. The preview and saved views load it directly from the provider without a referrer. This discloses the image request and network address to that provider. No provider image bytes are copied into Storage. Recheck provider image rights and branding before any hosted or commercial release.

An upload replaces the linked image or previous upload only on successful Save. The file stays in the tab while editing. Folio checks size, declared type, signature and browser decoding. Storage enforces a 5 MiB limit and a JPEG, PNG or WebP MIME allowlist. It stores original bytes, which can contain embedded photo metadata. Browser checks do not guarantee the contents of files uploaded by other clients.

The private `book-covers` bucket uses immutable random names under the authenticated user ID. Reads use authenticated downloads and temporary blob URLs revoked at unmount. The database stores the object path, never a public or signed URL. Row-level policies prevent deleting a referenced upload, including archived books. A failed image shows the existing title placeholder. Retry from Details or Edit, choose a different source or remove the cover.

## Backup and recovery policy

- Keep originals of uploads outside Folio during local development. A database dump alone cannot restore uploaded files. The hosted private bucket is covered by [daily encrypted Mac backups](BACKUPS_AND_MONITORING.md).
- Before destructive maintenance, pause writes and capture the database, user identity mapping and private objects together. For hosted operation, require daily encrypted snapshots with 30-day retention and restricted administrator access. Record each object path, media type, byte size and SHA-256 digest in a private manifest. Include archived records. Exclude credentials, tokens, temporary URLs, drafts and external image bytes.
- Restore into an isolated environment first. Recreate the private bucket and policies, restore user IDs and books, then restore objects through the Storage API preserving paths and ownership. Check manifest hashes, missing references and owner versus second-account access before reopening writes. If a provider link expires, repeat lookup or upload an image.
- Replacement and failed-save cleanup are best effort across separate Storage and database requests. Interrupted uploads, failed cleanup and hard deletes may leave private objects. The half-hourly monitoring job reports unreferenced objects older than 24 hours. Review objects older than 24 hours against all active and archived references, verify the backup and recheck references before removing confirmed orphans through Storage. Never delete Storage metadata directly. Remove owned objects before account deletion.

## Local checks

Use the local stack with Storage enabled and the metadata function serving with server-only credentials. Run `node --experimental-strip-types scripts/test-covers.mjs` for isolated accounts and `node --experimental-strip-types scripts/test-metadata-live.mjs` for real catalogue requests. The storage test substitutes a decoder in Node. Chrome separately exercises the browser decoder.

Both providers returned actual image responses for ISBN 9780547928227. Local checks covered account isolation, anonymous denial, immutable uploads, protected references, failed writes, replacement and removal. Headless Chrome at 320 CSS pixels covered edition preview, save, corrupt image rejection, upload, reload, blocked download, retry and removal. Disposable test accounts and objects were removed. Hosted restore drills, physical devices and spoken screen-reader checks remain open.
