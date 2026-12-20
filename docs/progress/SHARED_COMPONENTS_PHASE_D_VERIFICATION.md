# Shared components and Phase D browser verification

Date: 2026-12-16; native-browser follow-up completed 2026-12-17
Scope: verify the existing session-based prototype and shared components. Figma matching is deferred by the owner. No backend, persistence, deployment or production-device acceptance is included.

## Result

Browser verification passed after the fixes below. D.01, D.02, D.04, D.05 and D.06 are complete for the requested browser scope. D.03 remains partial: keyboard, measured targets, contrast and automated accessibility checks pass, but physical-device and spoken screen-reader acceptance remain open. Figma acceptance remains deferred rather than implicitly approved.

## Shared-component coverage

| Scope                                  | Evidence                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C.01.2 Button integration              | Native form submission via Enter, FormData value, and forwarding a native button ref to focus the submit button verified in the new Native controls story. Earlier Button/IconButton size, disabled/loading, keyboard and reduced-motion evidence remains in C01_2_BUTTON_PROGRESS.md.                                                                                                   |
| C.01.3 Native form and search controls | Associated required labels, help/error IDs, invalid states and first-invalid focus checked in the real Add/Edit form. Read-only and disabled examples, textarea, native select and controlled input are available in a dedicated story. Search, no-results recovery and clear filters verified in the live application. No new generic Input/FormField API or form framework is claimed. |
| C.01.4 Status indicators               | Dedicated story covers all six reading statuses and ownership text. Text, rather than color alone, identifies status. Live Wishlist mark-owned/undo preserves Read status.                                                                                                                                                                                                               |
| C.02 Gallery/list/filter controls      | Empty/populated Library, long/unbroken titles, absent author, all ownership/reading filter options, genre and sort controls, gallery/list pressed state, no-results and clear-filter recovery checked. The new full-prototype stories exercise the real pages/provider.                                                                                                                  |
| Headers, empty states and covers       | Nine shared-library stories checked in Light/Dark: empty library, missing cover, gallery, compact list, status indicators, long header, available cover, failed cover and cover-source recovery.                                                                                                                                                                                         |
| Loading/error/offline presentation     | Six page-state stories checked in Light/Dark. Triggering a boundary error, restoring its data and retrying with Enter restores content. The Offline story verifies notice presentation, not a real network transition.                                                                                                                                                                   |

The 14 full-prototype cases, nine library-shared stories, six page-state stories and Native controls story each report **zero axe violations and zero inconclusive results in both themes**: 60 story/theme combinations. These are manually invoked Storybook addon scans, not an automated CI runner or WCAG certification. Explicit route/heading readiness and scan completion were checked; incomplete scan snapshots were discarded and rerun.

## D.01 — Viewport matrix

All 14 cases passed in Light and Dark at each size below: **252 asserted viewport cases**. Checks measured document horizontal overflow, visible interactive target dimensions, the main heading and desktop sidebar visibility. Every measurement asserts the actual innerWidth, innerHeight, theme and 16px root font size.

| Width × height (CSS px) | Scope                             |
| ----------------------- | --------------------------------- |
| 320 × 800               | Narrow-screen stress case         |
| 360 × 800               | Android-sized                     |
| 393 × 873               | Android-sized                     |
| 412 × 915               | Android-sized                     |
| 768 × 1024              | Tablet                            |
| 1023 × 768              | Below desktop navigation boundary |
| 1024 × 768              | Desktop navigation boundary       |
| 1440 × 900              | Desktop                           |
| 1920 × 1080             | Large desktop                     |

Cases: empty Home/Library/Wishlist; populated Home/Library/Wishlist; Details; Edit; Add; Discover; Settings; missing Details record; missing Edit record; unknown route. Discover is honestly presented as manual fallback: catalogue search/recommendations are not implemented.

Additional landscape: **28 cases** at 873 × 393, all 14 cases in both themes. Actual dimensions were asserted. No measured horizontal overflow or targets below 44 × 44 CSS px were found.

Test-harness correction: an intermediate regression run measured the wrong tab at 1280px because the browser viewport control followed a different selected tab. Those results were discarded. The final matrix uses one isolated tab, explicit dimension assertions and 28 recorded cases per expected width. Only the corrected run is counted above.

## D.02 — Long text, covers and enlarged text

Fictional fixtures include a very long unbroken title, long author, missing author, missing covers and private-note text. Fixtures are confined to Storybook; production has no seed inventory. The real live-app flow also used a separate fictional book and cleared it afterward.

At **200% root text size (32px)**, all 14 cases passed at 320 × 800 and 1024 × 768 in both themes: **56 asserted cases**. This tests text enlargement; it is not evidence of browser UI zoom or OS text scaling.

At 320px/200% text, Settings was scrolled to the document bottom. The final section bottom was 592.80px, above navigation starting at 624.61px. Navigation measured 175.39px high; main bottom padding measured 207.39px. Thus wrapped navigation leaves about 32px clearance after the final content.

At 1024 × 320, the sidebar scrolled independently from scrollTop 0 to 166 and back, with page scrollY 0 and sidebar top 0 throughout. At 1440 × 900, page scrollY moved 0 → 600 → 0 while sidebar top remained 0.

## D.03 — Keyboard, targets and contrast

Passed live-app checks:

- Enter activates manual addition and form submission; Space activates the gallery/list toggle and theme controls.
- Empty-title submission exposes an alert summary and focuses the required invalid title input, with its error referenced through aria-describedby and a visible outline.
- Excessive page progress focuses the invalid progress field and exposes its error. Switching to percentage clears progress and applies a maximum of 100; 50% saves correctly.
- The skip link moves focus to main. Route changes focus main and reset page scrolling.
- Search with an unmatched query exposes no-results; clearing filters restores the collection. Ownership filtering and gallery/list switching work, with aria-pressed true in list mode.
- Light/Dark/System controls expose the selected pressed state. The live test restored System.
- All visible native links/buttons/inputs/selects/textareas in the route matrix meet the project's 44px minimum in both axes, including enlarged-text and landscape cases. This measures CSS targets rather than touch hardware behavior.

Measured contrast from resolved CSS color tokens:

| Pair                             | Light   | Dark    | Threshold |
| -------------------------------- | ------- | ------- | --------- |
| Primary text / surface           | 16.53:1 | 14.41:1 | 4.5:1     |
| Secondary text / surface         | 6.44:1  | 8.25:1  | 4.5:1     |
| Accent text / subtle surface     | 5.86:1  | 6.50:1  | 4.5:1     |
| Primary button text / accent     | 6.89:1  | 10.28:1 | 4.5:1     |
| Destructive button text / danger | 6.57:1  | 8.57:1  | 4.5:1     |
| Control border / surface         | 4.03:1  | 4.75:1  | 3:1       |
| Invalid border / surface         | 6.57:1  | 7.61:1  | 3:1       |

These are specific opaque token-pair calculations, supplemented by axe text-contrast checks and visible focus inspection; they do not certify every possible user-agent state or focus-indicator contrast combination.

Still open under D.03: spoken screen-reader loading/error announcements and reading order, physical touch and Android keyboard/inset/system-Back behavior. The initial run could not reliably operate Chrome emulation; the successful native-browser follow-up below supersedes that limitation for reduced motion, real offline/reconnect behavior and browser zoom. Device OS text scaling remains outside this browser-only scope.

## D.04–D.05 — Startup and prototype review

Verified a fresh live application starts with the empty Home onboarding. Added a fictional Want to Buy/Read book, recovered its draft after navigation, saved it, edited progress and notes, and checked its Library and Wishlist behavior. Ownership changes and undo did not change its Read status. Missing-record and unknown-route recovery were included in the route matrix. Session-only notices remain accurate.

After verification, reloaded the dedicated live-app test tab and confirmed **0 books and 0 drafts**, then closed it. Theme preference was restored to System. Responsive viewport overrides were reset and in-app test tabs were closed. No persistence, authentication, provider request, deployment or release approval is implied.

## Fixes made

1. Added 44px targets to plain content links in the application shell.
2. Added the missing h1 to missing-record Edit and h2 section headings above Library/Wishlist card h3 headings.
3. Added contrasting form-control borders and dark-theme danger/on-danger tokens.
4. Prevented min-content sizing from widening empty states and constrained long action-link text.
5. Made Details column count depend on its content container's width, so enlarged desktop text reflows into one column.
6. Let theme buttons wrap while preserving 44px widths; constrained mobile icon containers to their available width.
7. Measured mobile navigation with ResizeObserver and reserved its actual height in main content, including wrapped labels and safe-area padding.
8. Corrected the mobile-navigation align-items typo.
9. Added reusable full-prototype, native-control, status-indicator and long-header verification stories using fictional data.

## D.06 — Closeout and remaining work

See ADR-022 for the fixed-sidebar, measured-navigation and container-reflow decisions. Global checklist v12 records the browser closeout and native-browser follow-up without closing physical/assistive-technology acceptance or Figma matching.

Validation: local Biome, ESLint, TypeScript, Vite production build, seven domain regression tests, Storybook production build and git diff whitespace check. Installed binaries were used directly because the pnpm launcher previously stalled. Storybook's unmatched optional MDX pattern and large preview chunk warnings are non-blocking. Browser acceptance was run through CUA; no new browser-test framework or dependency was added.

Next: keep physical Android and spoken screen-reader acceptance pending as requested; revisit deferred visual acceptance and the persistence milestone separately. The requested browser checks are complete. The existing controls are verified in their current native implementation; this does not claim that separately packaged generic FormField/Input/Badge components have been created. No commit or push was performed.

## Native-browser follow-up — 2026-12-17

The owner requested completion of reduced-motion, offline and actual browser-zoom checks, leaving physical Android and spoken screen-reader acceptance pending. Tests used a dedicated native Chrome tab and the actual DevTools/zoom UI through CUA. No operating-system network or accessibility preferences were changed.

### Reduced motion — passed

Added `Verification/Browser environment`, a development-only Storybook story using the real LoadingState, Button and IconButton. Its Measure action reads matchMedia, navigator.onLine, viewport/pixel ratio, root font size, document overflow, and computed CSS animation/transition styles, exposing results in visible text.

- Baseline: reduced motion false; page spinner and Button/IconButton spinners at 0.8s; four skeleton pulses at 1.6s; button transitions at 0.12s. Root font 16px, viewport 1440 × 778 and pixel ratio 2 at 100% Chrome zoom; measured horizontal overflow 0.
- Applied Chrome's Emulate CSS prefers-reduced-motion: reduce command. In both Light and Dark, the page measured reduced motion true, all seven animated elements reported animation none/duration 0s, and all three button transitions reported 0s.
- Removed emulation using Don't emulate CSS prefers-reduced-motion. Measuring again reported reduced motion false and restored spinner/pulse animations and normal button transitions. This checks the real media-query response, rather than a CSS class that imitates it.

### Offline / reconnect / reload — passed within prototype limits

Created one fictional Want to Buy book with Untracked reading status through the live app, then changed its edit-draft notes. Selected the actual DevTools Network Offline profile, rather than dispatching synthetic browser events.

- The offline notice appeared. Title/metadata/status fields, notes and Save changes became disabled; the exact unsaved draft text remained present.
- Navigated to the already-loaded Wishlist: the saved book remained visible and Mark as owned was disabled. Details remained browsable with ownership and reading selects disabled. The saved notes still contained the original text, confirming the unsaved edit had not silently persisted.
- Returned to Edit while still offline: the draft still contained the changed text.
- Selected No throttling: the notice disappeared, inputs and Save changes re-enabled with the same draft text. Saving returned to the same book record with success feedback and the updated notes.
- Tested a full reload in Offline mode. Chrome displayed ERR_INTERNET_DISCONNECTED, consistent with the explicit absence of a service worker/persistent offline cache. This is a verified product limitation, not a claim that cold-start offline browsing works.
- Restored No throttling and reloaded online. Settings showed 0 books and 0 drafts with an internet connection. No real collection data was used or retained.

### Actual browser zoom — passed for reviewed screens

Used Chrome's native zoom controls, observing the toolbar/popup values, rather than changing CSS root font size or the Storybook preview scale.

- Established 100% baseline, then confirmed actual 200% and 400% values in Chrome.
- Home, Library, Wishlist, Discover and Settings were navigable in both Light and Dark at both 200% and 400%.
- Reviewed populated Details and Edit at 200%, and Edit's Save/Cancel controls at 400%. Vertical scrolling kept the final actions above bottom navigation. Reviewed Settings at the document bottom at 400%, also with clearance above navigation.
- Submitted the empty manual Add form at 400% in Light. The validation summary appeared, the required title field received visible focus, and the field remained visible above the fixed navigation.
- Native Chrome displayed a 360 × 194.50 CSS px content viewport at 400% on the 1440px-wide browser window. Representative screenshots showed wrapping/reflow without horizontal clipping of the inspected content and controls. These visual/interaction checks complement the earlier measured viewport matrix; they are not a fresh automated 14-state zoom matrix.

### Cleanup and status

Restored the original 90% Chrome zoom and Dark theme, normal motion and No throttling. Confirmed zero books/zero drafts and an online indicator after the reload test. Closed both temporary native measurement/test tabs; pre-existing user tabs were left open. No application production behavior or dependency changed. The only new source is the development-only measurement story.

The requested browser follow-up is complete. Physical Android and spoken screen-reader checks remain pending by the owner's instruction; Figma matching remains deferred. Overall D.03 is still partial for those manual acceptance checks.
