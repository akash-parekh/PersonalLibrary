# Metadata acceptance and retention — 2026-12-17

The first two v16 next steps are complete for the local application. Covers,
hosted deployment and deferred physical-device/spoken-screen-reader checks are
outside this slice. [ADR-024](../adr/ADR-024.md) records refresh and duplicate rules.

## Behavior

Add/Edit share edition review with selectable title, author, ISBN, pages, genre and
series changes. Review receives focus; native checkboxes expose old/new values.
Unknown values are unchecked so refresh preserves existing knowledge unless the
user explicitly selects a clearing change. Applying focuses Title; only Save
persists. Notes, ownership, reading state, progress, rating and dates are retained.
Refreshing an older version still rejects stale writes and keeps the draft.

Private book metadata stores the last reviewed source, edition/volume ID, URL,
retrieval timestamp and the normalized source snapshot. Detail pages show attribution
and its source link; fields may include manual edits. Genre uses Hardcover's
explicit Genre tags or Google categories. Series uses Hardcover's featured-series
name; absent Google series data remains blank. The live Hardcover JSON shape was
inspected rather than guessing its GraphQL fields.

Equivalent ISBN-10/13 duplicates are blocked both client-side and by a database
unique index, including archived books and concurrent writes. Same-record edits
can change representation. Pre-existing equivalents abort the migration without
merging or deleting data; this local migration applied without conflicts.

## Quotas and recovery

Every outbound provider request reserves capacity through a service-role-only
SQL function. Advisory locks and private token-bucket state coordinate concurrent
workers and accounts. Failed requests count; budget/database errors fail closed.
No query text, user notes or credentials are stored in budget tables.

| Scope                   | Minute ceiling | Rolling 24-hour ceiling | Burst/refill                   |
| ----------------------- | -------------- | ----------------------- | ------------------------------ |
| Account                 | 10 searches    | —                       | Existing account minute window |
| Hardcover, all accounts | 50 requests    | 4,500 requests          | 8 tokens, 50/min refill        |
| Google, all accounts    | 30 requests    | 900 requests            | 4 tokens, 30/min refill        |

These app ceilings sit below Hardcover's documented free-tier 60/min, burst 10
and 5,000/day limits. Each current query uses one top-level field. Google limits
are conservative app ceilings; the project's console quota can be lower. Other
apps sharing these credentials aren't counted here, so use dedicated credentials
and retain upstream fallback. The database values are adjusted via migrations.

Live empty search returned no results. A deliberately invalid Hardcover test token
returned HTTP 401 and correctly used Google; invalid test credentials for both
providers returned 401/400 and an empty result with manual-entry instructions.
Configured secrets were unchanged and never printed. Network/provider failures are also fixture-tested; calls have eight-second
timeouts. The UI surfaces account-limit errors from the function.

## Acceptance evidence

- 49 transactional SQL tests pass; SQL lint reports no public-schema errors.
  Coverage includes private attribution, malformed provenance, equivalent ISBNs,
  archived identity, account isolation, minute/day quotas, burst exhaustion/refill
  and denied client access to provider budgets.
- 24 domain/provider/review tests and four Deno handler tests pass. Review tests
  verify selective replacement, explicit clearing, private-field preservation and
  progress validation. Handler tests reject anonymous/malformed/limited requests
  before any provider request.
- Real HTTP/repository regression passes, including attribution round trip,
  version conflicts and account isolation.
- Live coverage: exact Hobbit ISBN and title search; The God of Small Things and
  A Brief History of Time each returned ten Hardcover editions. Google fallback
  returned a matching ISBN. This samples coverage, not universal catalogue parity.
- Live authenticated function, saved source/genre/series, reviewed update and stale
  rejection pass. Lookup alone leaves inventory empty. Disposable users removed
  in finally blocks.
- 48 responsive cases pass: four states (review, empty, failure, Google fallback),
  Light/Dark, 320/768/1440 widths, 100%/200% root text. Asserted viewport, theme,
  root font, no horizontal overflow and >=44px action/label targets. An initial
  fixture-only input/heading overflow was fixed; only the corrected run is counted.
- Eight explicit Storybook axe scans (four states × two themes) report zero
  violations and zero inconclusive results. Keyboard Enter/Space, review focus,
  Tab into field selection and selective application were verified. This does not
  claim spoken screen-reader or physical Android acceptance.
- Browser refresh of an existing book updated selected fields, preserved an
  unchecked custom genre, notes, ownership and reading progress, and saved source
  edition ID/time/link through a direct reload. Same book ID retained. Signed out
  and removed the disposable account/book.
- Whole-source ESLint, TypeScript, formatting, app and Storybook builds pass.
  Existing large-chunk/no-MDX warnings remain non-failing. No hosted deployment.

## Provider policy review

Read the live pages, including rendered Hardcover documentation because the web
search cache served an older version. New PATs support `read:catalog`, or its two
narrow scopes `read:catalog:data` and `read:catalog:search`; no write scope is needed.
The configured token works; no credential permissions were changed automatically.
Hardcover permits personal projects to use public API data within its limits;
commercial/public use has additional data/artwork restrictions. No private
Hardcover user data or covers are requested by this slice.

Google requires source attribution, links, result-order preservation and approved
branding. Results are not mixed with Hardcover results; result/review/detail views
link to the source and include the supplied Google attribution graphic. The action
label is Search. Google's Books-specific terms restrict charging without separate
permission and require content-removal/contact handling. Recheck those release
requirements if distributing this personal app. No fees, public site or deployment
were introduced here.

Sources: [Hardcover API and limits](https://docs.hardcover.app/api/getting-started/),
[scopes](https://docs.hardcover.app/api/graphql/actions/),
[policies](https://hardcover.app/pages/policies),
[Google branding](https://developers.google.com/books/branding),
[Google Books terms](https://developers.google.com/books/terms).
