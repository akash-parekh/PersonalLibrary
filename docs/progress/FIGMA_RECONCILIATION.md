# Figma reconciliation

Date: 2026-12-17
Status: selected design refinements implemented and verified; practical implementation deviations accepted under ADR-023. Earlier findings below are preserved as the pre-change review.

## Accepted implementation — 2026-12-17

The owner delegated design judgment: “As a Design Engineer, accept changes which makes the most sense.” [ADR-023](../adr/ADR-023.md) records the resulting decisions and supersedes the blanket correction order below.

Implemented Soft palette parity, neutral Secondary/badge text, regular serif headings and card titles, 10px control radii, 20px medium-button/action-link padding, 1.4 button/link line height and 45% disabled opacity. Preserved semantic disabled backgrounds, loading feedback, borders and focus. Heading sizes now use 40px display / 20px section / 18px subsection at the normal root size, with 14px card titles.

Gallery columns now depend on actual container width in rem units. Verified two columns at 320px normal text, one at 320px/200% text, one at 1024px/200% text and six on Library at 1440px normal text, in both themes. Home and other default shelves keep a five-column maximum; Library opts into the denser layout.

Accepted existing functional page compositions, native controls, optional unknown metadata, explicit theme selection and honest availability notices. Decorative asset exports and unimplemented services are follow-up work; those are not substituted with fabricated artwork or nonfunctional controls.

### Verification for this change

- Eight focused Library cases assert the viewport, theme, root font and expected track count. All passed with no horizontal overflow or visible interactive targets below 44px.
- Medium Secondary computed style: 10px radius, 12px/20px padding, weight 400, 19.6px line height at 14px font, Light background #e7eee9 and text #17211c. Space activates the list toggle and updates aria-pressed.
- All 14 existing full-prototype stories passed at 1440 × 915 / 100% root text and 320 × 915 / 200% root text, in Light and Dark: 56 asserted layout/target cases. The interrupted wider run was discarded and rerun as four complete 14-case batches. An earlier unscoped h1 measurement picked up Storybook tooling; the accepted application h1 measurement uses #storybook-root and confirms 40px.
- Biome, ESLint, TypeScript, application build, Storybook build and all seven existing domain tests pass. An initial lint run overlapped Storybook output replacement; ESLint now excludes generated storybook-static just as it excludes dist. The pnpm launcher stalled, so validation used the installed local binaries and the script-equivalent commands.
- Temporary test tabs were closed and viewport overrides reset. Only fictional Storybook data was used. Existing unrelated working-tree changes were retained.

This is scoped design acceptance, not exact Figma parity, a fresh automated accessibility certification or production-service acceptance. Spoken screen-reader and physical Android verification remain deferred; parent task counts are unchanged.

The owner resumed Figma reconciliation and kept spoken screen-reader and physical Android checks deferred. No acceptance items were closed by this review.

## Retrieved evidence

The authenticated connection and a file session succeeded. `get_design_context` returned code and a screenshot for [Design checks & implementation acceptance](https://www.figma.com/design/HwGIswDMqq6iAnFTYLnHks?node-id=14-11492). Subsequent interaction-context and page-inventory requests both returned the Starter tool-call limit. Authentication success does not establish remaining design-read capacity.

The acceptance reference confirms two cover columns on narrow screens at normal text size, one column for enlarged text, visible keyboard focus, first-invalid-field focus, draft retention on failure, independent ownership/reading status and an explicitly limited prototype. Existing browser evidence is recorded in SHARED_COMPONENTS_PHASE_D_VERIFICATION.md; this review does not repeat or extend those runtime results.

## Preliminary source differences

The retrieved acceptance sheet embeds a Light Secondary button example. These are source-level differences, not rendered visual acceptance or a complete component specification:

| Property           | Figma embedded example | Current medium Secondary button |
| ------------------ | ---------------------- | ------------------------------- |
| Radius             | 10px                   | 8px (`--radius-md`)             |
| Horizontal padding | 20px                   | 16px (`--space-4`)              |
| Font weight        | 400                    | 500                             |
| Line height        | 1.4                    | 1.5                             |
| Background         | #e7eee9                | #e5efe9                         |
| Text               | #17211c                | #27654b                         |
| Minimum height     | 48px                   | 48px                            |

The design's Inter/Playfair Display families, 14px button text, primary text #17211c and accent #27654b have corresponding implementation values. Complete variants, Dark theme, disabled states and responsive screen specifications were not retrieved. No production styles were changed from this isolated example.

## Signed-in browser follow-up

The owner supplied the file link, signed in and authorized continued browser checks. The browser now exposes the canvas, searchable layers and editable design inspector independently of the MCP quota. Browser access supersedes the earlier access blocker. The inspection used the Figma UI; no further MCP reads were made.

Read the canonical Button, Input and Sidebar component sets and these screen references:

| Reference                        | Figma node   | Review                                                                                    |
| -------------------------------- | ------------ | ----------------------------------------------------------------------------------------- |
| Desktop Light Home               | 2:47         | Full-frame visual review                                                                  |
| Desktop Light Library            | 2:124        | Full-frame visual review                                                                  |
| Desktop Light Details            | 3:540        | Full-frame visual review                                                                  |
| Desktop Light Discover           | 3:592        | Full-frame visual review                                                                  |
| Desktop Light Wishlist           | 3:677        | Full-frame visual review                                                                  |
| Desktop Light Add Book           | 3:760        | Full-frame visual review                                                                  |
| Desktop Light Settings           | Not captured | Full-frame visual review by exact frame name                                              |
| Responsive Dark 320              | 14:10978     | Full-frame visual review, 320 × 915 design dimensions                                     |
| Responsive Light 320 / 200% text | 14:10926     | Full-frame visual review, one cover column and two navigation rows                        |
| Desktop Dark Library             | 2:314        | Inspector confirms 1440 × 1320 and Canvas #111715; full-frame visual review still pending |

Settings is identified by its exact searchable frame name; use that name rather than relying on an unconfirmed node ID. Canonical Button set is 8:4329; Input set is 8:4332. The Button set has six variants: Primary, Secondary and Disabled in Light and Dark. All six share 20px horizontal / 12px vertical padding, 10px radius and 48px minimum height. The child label uses Folio/Body 14/140. Dark Primary uses #8fd1ae with #111715 text; Dark Secondary uses #26392e with #edf4ef text. Disabled uses the Secondary palette with 45% component opacity. Light Primary uses #27654b with white text. The earlier Light Secondary differences are confirmed rather than hypothetical.

## Confirmed reconciliation findings

These are checks, not implemented corrections. Source comparison uses the current working tree, including its existing uncommitted changes.

| Priority / scope                      | Design                                                                                                                            | Implementation / finding                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 — Enlarged-text gallery             | Narrow 200% text reference uses one column                                                                                        | Rendered Library at asserted 320px viewport, Dark and 32px root font still has two 104px tracks with a 48px gap. This is a design mismatch even though earlier overflow/target checks passed.                                                                                                                                                                            |
| 1 — Button and link styles            | Values above; neutral Secondary text                                                                                              | Medium Button uses 16px horizontal padding, 8px radius, 500 weight, 1.5 line height and 50% disabled opacity. Secondary uses accent text. Page action links duplicate styles and also need reconciliation. Existing focus, loading and native form behavior must be retained.                                                                                            |
| 1 — Soft palette                      | Light #e7eee9; Dark #26392e                                                                                                       | Current accent-subtle tokens are #e5efe9 and #293e33. Primary accent, primary text, canvas and font families have matching values. Complete token parity is not established.                                                                                                                                                                                             |
| 2 — Sidebar / branding                | 240px sidebar, vertical brand mark, “Folio.”, “YOUR PRIVATE READING ROOM”, plain navigation, day/night forest artwork and caption | 240px width matches at normal text size. Current horizontal Lucide BookOpen branding, “Folio”, “My Personal Library”, icon navigation, footer Settings/theme controls, active-link treatment and absent forest artwork do not match. Exact logo/artwork exports are still required.                                                                                      |
| 2 — Library                           | Six cover columns at 1440px, compact search, status chips and discrete list/sort/filter actions                                   | Runtime at asserted 1440px Light shows five 208px tracks with 24px gaps. Current native filter grid is functional but visually different. Series search is mentioned by the design; current query searches title/author/ISBN.                                                                                                                                            |
| 2 — Card typography                   | Serif title beneath each cover                                                                                                    | Current card h3 explicitly uses the sans family. Dynamic cover artwork/content must remain data-driven; fictional design-sample covers must not become production inventory.                                                                                                                                                                                             |
| 2 — Home                              | Continue-reading horizontal cover/detail panel with Update progress; Up next and Recently added galleries                         | Current Continue reading uses the shared gallery, adds a statistics strip, and has no inline Update progress action. Heading “Your reading room.” and supporting sentence match in content. Reading Goal is a separate unimplemented feature.                                                                                                                            |
| 2 — Wishlist                          | Five-cover gallery followed by ownership action panel and series-intention section                                                | Current page renders a list card/panel per wish with a purchase-priority filter. Independent ownership/reading behavior matches the contract; composition does not. Series intentions are unimplemented scope.                                                                                                                                                           |
| 2 — Details                           | “Book details” page heading, cover and details inside a shared surface, status pills and separate actions below                   | Current page uses the book title as h1, cover outside the metadata surface, inline native status selects and Edit inside the panel. Archive is unimplemented.                                                                                                                                                                                                            |
| 2 — Add/Edit                          | Compact soft-filled fields; focused field reference groups label/value/helper in one 10px-radius block                            | Current labeled surface-filled fields use visible borders and a two-column desktop form, with a larger set of functional inputs. Keep accessible borders, labels and validation while reconciling geometry. Author is marked required in the Add design but intentionally optional in current manual-entry behavior; resolve the requirement before changing validation. |
| 2 — Settings                          | Five simple flat surface sections and Add book action                                                                             | Section subjects match. Current sections have rounded bordered panels, richer copy and explicit three-way theme controls; Add book is suppressed. Honest unavailable-service/session notices remain necessary.                                                                                                                                                           |
| Feature scope — Discover and services | Catalogue search/recommendations, import/archive/account/cache flows appear in design                                             | Current manual fallback and availability notices accurately represent the session prototype. These gaps require feature work, not cosmetic substitute controls.                                                                                                                                                                                                          |

## Runtime evidence and limits

Used the existing full-prototype Storybook story `verification-full-prototype--populated-library`, whose fictional fixtures remain outside production. Inspected rendered Library in Light at 1440px and Dark at 320px with the story's 200% text argument. Read computed grid tracks and asserted viewport width, theme and 32px root font. The initial narrow read occurred during route loading and is excluded; the loaded gallery measurement above is the accepted result. No application data was created or retained. Closed the temporary comparison tab and reset temporary viewport overrides; kept the Figma tab for continuation.

No source behavior or styling changed and no build/test rerun was needed for this documentation-only follow-up. No complete Light/Dark per-screen matrix, screenshot-diff suite, exact asset verification, or prototype-interaction graph acceptance is claimed. Spoken screen-reader and physical Android checks remain deferred. C.01–C.06 remain partial, and the baseline count stays 14/21.

## Correction order

1. Correct enlarged-text column reflow, then Button/action-link metrics and the confirmed Soft palette differences. Verify keyboard/focus, contrast, loading/disabled states and both themes after changes.
2. Export and reconcile the canonical logo and sidebar illustrations; reconcile card typography, page headings and shared surface/spacing styles.
3. Reconcile Library filters/gallery, Home Continue reading, Wishlist and Details composition; review the manual form's author requirement against approved optional-metadata behavior.
4. Repeat rendered desktop/narrow Light/Dark comparisons and relevant browser checks for each changed scope. Extend design review to missing-cover/loading/error/empty states, remaining responsive references, and prototype interactions before closing visual acceptance.

## Earlier MCP resume point (superseded by browser access)

When design-read access is available, retrieve the page inventory and required interaction context, then obtain full component variants and desktop/narrow Light/Dark screen contexts with screenshots. Reconcile shared tokens and controls first, followed by Home, Library, Wishlist, Details, Add/Edit, page states and Settings. Compare rendered output, preserve the completed accessibility fixes and record each accepted scope. C.01–C.06 remain partial. Spoken screen-reader and physical Android acceptance remain deferred under D.03.
