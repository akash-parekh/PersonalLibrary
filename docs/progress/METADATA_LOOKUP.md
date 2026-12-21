# Book metadata lookup — 2026-12-17

Add Book now offers explicit title/author/ISBN search before manual entry. The
server searches Hardcover and Google Books together, interleaves their ranked
results, prefers Hardcover for duplicate ISBNs, and applies works-first edition
ordering with at most four editions per work. Search returns up to 60 candidates
per page and the client can load further pages. Hardcover title search resolves
work IDs to individual editions; ISBN search filters editions by the supplied
identifier. Results show source, ISBN, publisher, date, format and, when known,
language (Google `volumeInfo.language` normalised with `Intl.DisplayNames`;
Hardcover edition `language.language`). Review displays page count, language and
a source link. Applying a selection populates only title, author, ISBN and pages,
with confirmation before replacing an existing draft. Saving still runs the
existing duplicate and domain validation and requires an explicit save. Notes,
reading state, dates and ownership are preserved.

The authenticated Edge Function sends only search text to providers. Tokens remain
server-side. Each provider call times out after eight seconds; there are at most
two Hardcover requests plus one Google Books request per lookup, run together
with partial results retained if one provider is unavailable or out of budget.
Unknown/invalid ISBN and page counts remain empty. Errors do not include raw provider responses or
credentials. Responses use no-store. Storybook previews cannot invoke lookup.

Migration 20261217000200 adds an atomic ten-searches-per-minute account budget,
shared across function workers, with no stored search text. The private budget
table is inaccessible directly to authenticated/anonymous roles. The function
validates the caller through Supabase Auth before spending budget or invoking
providers. Keep gateway JWT verification enabled as an additional check.

## Server setup

The migration has been applied to this local stack. For a fresh local checkout,
apply migrations with `supabase migration up`. Copy
`supabase/functions/.env.example` to the ignored
`supabase/functions/.env.local`, then set the provider credentials there. These
are server secrets, never `VITE_` variables. Start the local function with:

```sh
supabase functions serve --env-file supabase/functions/.env.local
```

That serves both local functions; pass `metadata-lookup` to serve only lookup.
For Delete account, the local `delete-account` function uses the injected
service-role key to remove the caller's Auth user and private covers; never put
that key in client configuration.

For hosted deployment, apply migrations and set the two provider secrets through the
Supabase secret manager before deploying `metadata-lookup` and `delete-account`. Configure provider
quotas/restrictions for that environment. Do not disable JWT verification.
The hosted deployment from 2026-12-19 has not been redeployed with
`delete-account`; see the [hosted release follow-up](HOSTED_RELEASE.md).

## Verification

- Nine fixture provider tests plus seven existing domain tests pass.
- Two Deno handler tests pass: CORS/method handling, unauthorized denial, invalid
  query handling and budget denial avoid provider calls.
- All 28 transactional database tests pass, including the six budget checks.
- SQL lint has no public-schema errors; generated database types updated.
- TypeScript, whole-repository ESLint, Deno type checking and formatting pass.
- Application and Storybook builds pass with existing chunk/no-MDX warnings.
- Live follow-up below verifies provider responses and the desktop save flow.
  Narrow-layout and broader catalogue-coverage acceptance remain open.

## Remaining scope

The metadata hardening/retention follow-up is now complete locally: global quotas,
responsive/accessibility checks, provenance, reviewed refresh, genre/series mapping
and equivalent-ISBN checks. See [current evidence](METADATA_HARDENING.md).
Covers, hosted release and deferred physical/spoken acceptance remain separate work.

References: [Hardcover API setup](https://docs.hardcover.app/api/getting-started/),
[search](https://docs.hardcover.app/api/guides/searching/),
[edition schema](https://docs.hardcover.app/api/graphql/schemas/editions/),
[Google volume search](https://developers.google.com/books/docs/v1/reference/volumes/list),
[Supabase function authentication](https://supabase.com/docs/guides/functions/auth).

## Live verification follow-up — 2026-12-17

Used the owner-provided ignored server environment file; no credentials printed,
copied into browser configuration or committed. Started the local Edge Function
with gateway JWT verification enabled.

- Hardcover ISBN `9780547928227` returned one matching edition (HTTP 200).
- Hardcover title/author search `The Hobbit Tolkien` returned nine editions using
  search IDs and edition resolution (both provider requests HTTP 200).
- Google Books with Hardcover omitted from that test call returned one result for
  the same ISBN (HTTP 200), verifying the live fallback adapter independently.
- A disposable authenticated account invoked the local function successfully;
  anonymous invocation returned 401. Lookup alone left inventory empty. The account
  was deleted in the script's finally block.
- In the browser, a separate disposable account searched that ISBN and reviewed
  The Hobbit, J.R.R. Tolkien, 300 pages, published 2012-09-18 by Houghton Mifflin
  Harcourt. Cancelling the replacement confirmation retained the draft/review;
  accepting it populated the four metadata fields and focused Title.
- Explicit save and direct detail-page reload retained title, author, ISBN, page
  count and the fictional private note. Ownership remained Not Owned and reading
  remained Untracked. Signed out, then deleted the disposable account/book.

Re-run the HTTP/provider checks explicitly (they make real provider calls):
`node --experimental-strip-types scripts/test-metadata-live.mjs`.
The local app and function servers were left running for continued development.
No hosted deployment, full responsive acceptance or provider-wide quota validation
is implied by this focused live pass.

Current closeout: [metadata hardening and retention](METADATA_HARDENING.md). This supersedes earlier limitations on provenance, refresh, quotas and responsive checks.
