# C.05–C.06 — Page states and Settings

Date: 2026-12-16
Status: functional implementation and recorded browser verification complete; exact Figma visual acceptance pending. No parent task is marked fully accepted on visual evidence alone.

## C.05 implementation

- BookCover reserves a portrait area, supports an optional image source with contain sizing, displays loading text, and handles unavailable or failed images with the existing readable title placeholder. Source changes reset the failure state. Standalone covers have an accessible image name; covers inside already-named book links are decorative.
- LoadingState provides a live loading label, spinner and optional noninteractive cover skeletons. CSS disables spinner and pulse animations for reduced-motion preference. Lazy-loaded feature routes now use a real Suspense fallback; no artificial loading delays were introduced into the application.
- ErrorState provides a labelled error, alert semantics, optional retry action and recovery content. PageErrorBoundary isolates route render failures while leaving navigation and LibraryProvider session state outside the failed subtree. Retry focuses recovered content; navigation resets the boundary. Persistent import failures may require returning to another available page and a later reload; retry does not guarantee a failed module can be fetched offline.
- Manual form save exceptions show a recoverable error without clearing the draft. This exception branch was inspected; the generic boundary/retry flow was browser-tested independently.
- OfflineNotice responds to online/offline browser events. Form fields/saving, details status changes and Wishlist ownership actions are paused offline, with provider-level write guards. Existing session books remain in memory; there is no service worker, persistent offline cache or sync service.

## C.06 implementation

- Responsive Settings now has Appearance, Privacy and account, Book metadata, Your data, and Connection and offline access sections.
- Light/Dark/System controls use the existing device-local preference. Corrected the System accessible label and existing theme-transition token typo. The active preference and resolved appearance are exposed in text.
- Session book/draft counts and links to manual entry and the Library are functional. Unsupported account/sync/catalogue/import/export/backup services are described honestly and have no fake working controls.
- Settings and state stories reuse real styles and components. The Settings story isolates theme controls from application preference storage.

## Verification

- Local Biome, ESLint, TypeScript, application production build and Storybook production build pass. Existing optional MDX-pattern and Storybook chunk-size warnings remain non-blocking. Seven domain regression tests pass.
- Live Chrome Settings: Light, Dark and System selection, active/resolved labels and synchronization with the sidebar controls verified. Final application preference restored to Dark.
- Storybook axe diagnostics: loading gallery, recoverable error, offline notice, failed-cover and Settings stories each report zero violations and zero inconclusive results in both Light and Dark.
- Error boundary story: intentional render failure produces the recovery UI; after restoring the test data, Tab/Enter retry restores content and focuses its container.
- Cover source recovery: unavailable source renders a named fallback, an available local SVG fixture renders a named cover, and switching back restores the fallback without a retry loop.
- Representative 360px Settings layouts reviewed in Light/Dark; live 320px Dark Settings also reviewed. No obvious horizontal overflow observed; this is not the full Phase D viewport matrix.
- Live offline test: a synthetic draft was entered, DevTools Offline triggered the notice and disabled fields/save while retaining the draft text. Restoring No throttling removed the notice and restored editing with the same text. Test draft was discarded afterward; Settings showed zero books and zero drafts. Offline emulation was removed and browser zoom restored to 90%.

## Remaining acceptance and limits

- Figma still returns its Starter MCP quota limit. Exact geometry, artwork and visual matching are unverified; C.05 and C.06 remain partial in the baseline, consistent with C.03/C.04.
- Reduced-motion CSS is implemented; this change did not independently emulate it for the new loading component. Full screen-reader speech, zoom/target-size matrix, physical-device behavior and broader Phase D checks remain open. Axe results are not a WCAG certification.
- No real auth, provider requests, persistent storage, import/export, backup/restore or offline caching were added. No commit, deployment or public Storybook publication was performed.

## Next action

Complete Figma visual reconciliation when access returns, then carry out Phase D across the complete prototype. Shared-component acceptance under C.01/C.02 remains separate. Introduce persistence only after the visual prototype review.
