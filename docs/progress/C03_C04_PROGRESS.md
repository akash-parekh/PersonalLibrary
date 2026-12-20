# C.03–C.04 — Functional frontend prototype

Date: 2026-12-16
Status: functional implementation complete for the scope below; exact Figma visual acceptance remains pending. No new parent task is marked fully accepted.

## Implemented

- C.03.1 Home: true empty startup, onboarding links, owned/read counts, Continue reading, Up next and Recently added derived from session books.
- C.03.2 Library: empty state, search by title/author/ISBN, independent ownership/reading/genre filters, title/author/recent sorting, gallery/list toggle, counts, no-results recovery and clear filters.
- C.03.3 Wishlist: ownership-based membership independent of reading status, High/Normal/Low purchase priorities, filtering, mark as owned and undo without changing reading status.
- C.04.1 Book Details: cover placeholder, optional metadata, ownership/reading controls, page/percentage progress, dates, rating, notes, edit link, save feedback and missing-record recovery.
- C.04.2 Manual Add/Edit: title required; optional author, ISBN, genre, series, total pages, status, purchase priority, progress, rating, dates and notes. ISBN checksums, duplicate ISBN/title-and-author rejection, progress/date/rating validation, error summary and links, focus on the first invalid field, draft retention across in-app navigation, cancel/discard confirmation and refresh warning for dirty forms.
- Supporting components: page header, empty state, missing-cover placeholder, book cards/gallery/list and semantic form controls. Added shared-component Storybook examples with fictional fixtures confined to stories.
- Discover entry preserves the Discover-first route, explains that catalogue lookup is disconnected and links to manual entry. It does not claim catalogue search or recommendation completion.
- Added a skip link plus route-level main focus and scroll reset. Existing routing, themes, CSS Modules and tokens retained; no new dependencies.

## State and privacy

LibraryProvider starts with an empty array. Books and drafts are held only in React memory; refreshing or closing the tab clears them, as stated on the relevant screens. No book data is written to localStorage, sent to providers or seeded into the application. Drafts survive route changes within the mounted application. There is no database, authentication, sync or persistent offline cache.

## Verification

- Seven native Node domain tests pass: empty/default semantics, ISBN-10/13 checksums, duplicate/edit handling, progress bounds including percent, date/rating bounds, normalization without mutating independent statuses, and duplicate title/author handling. Run `pnpm test:domain` on the existing Node 22 environment.
- Biome, ESLint, TypeScript, application production build and Storybook production build pass. Storybook retains non-blocking large-chunk and optional MDX-pattern warnings.
- Chrome review: initial empty Home; empty-title error and first-invalid focus; add form; draft navigation/recovery; save-to-details; edit without creating another record; excessive-page validation and correction; notes; percentage-mode reset and save; Library search/no-results/clear/list toggle; populated Home; Wishlist mark-owned and undo with independent reading status.
- Desktop theme controls and representative 320px Light/Dark layouts reviewed. Narrow form controls stack and bottom navigation stays visible. Route focus/scroll reset verified after fixing retained scroll position.

## Still pending

- Detailed Figma context remains blocked by the Starter MCP quota, including a retry after the user reported credits reset. Layouts use documented requirements and existing tokens; they are not certified as exact Figma matches. Production artwork, exact component geometry and full visual review remain open.
- Phase D full viewport matrix, enlarged-text/zoom, screen-reader speech, axe scans of the complete new screens, physical-device keyboard/inset/Back behaviour and production accessibility acceptance remain open. Representative checks do not close D.01–D.03.
- C.01.3/C.01.4 and C.02 component-level acceptance are not automatically closed by the supporting controls built here. No generic form-control framework was introduced.
- Later product scope remains unimplemented: live catalogue and edition selection/reviewed refresh, Reading Goal rules/UI, separate series wishes, archive/restore, import/export, persistent storage/auth, provider/scanner services and offline caching. Series here is optional metadata on an individual book.
- C.06 Settings remains outside this change. C.05 loading/error/offline component acceptance and D.05 prototype sign-off/D.06 closeout remain open.

## Next action

When Figma access is available, reconcile the new screens with the approved designs and finish visual acceptance for C.03/C.04. Complete shared-component acceptance and the Phase D checks before introducing persistence. Do not treat the checklist percentage as total V1 completion.
