# Folio — Global Checklist

Last reviewed: 2026-12-19
Progress: 19/21 (90.5%); 2 partial, 0 wholly pending
Version: 31
Current phase: All five web design phases are deployed for restricted testing. C.02–C.06 closed in V31. C.01 and D.03 share the remaining spoken TalkBack check. The [updated Android build](docs/progress/WEB_ANDROID_RELEASE_V31.md) passed emulator and physical Android 16 checks, including a live ISBN scan.

Implementation background: local Supabase authentication/persistence, metadata hardening and reviewed refresh verified; linked covers and private uploads verified locally. Authentication recovery and collection portability verified locally. Read-only offline startup, isolated caching and reconnect sync verified locally. Discover and annual reading goals verified locally. Android packaging and ISBN scanning verified on an API 36 emulator and a physical Android 16 phone. [Folio](https://akash-parekh.github.io/PersonalLibrary/) is deployed for restricted testing with Supabase Auth and Brevo SMTP. Signup passed with the built-in sender. Brevo recovery email arrived in the inbox and opened the password screen. Daily encrypted backups and half-hourly monitoring are enabled on the owner’s Mac. Practical design deviations accepted under ADR-023; physical Android testing passed and spoken TalkBack remains open.

## Phase A — Planning and design (5/5)

- [x] **A.01** — Confirm the technology stack and working application name. — Folio and stack v2.0 approved per technical planning report; full-stack compatibility pending.
- [x] **A.02** — Select visual direction and theme priority.
- [x] **A.03** — Approve desktop and Android navigation patterns.
- [x] **A.04** — Wireframe Home, Library, Wishlist, Details and Add/Edit. — Editable layouts and shared form-state references verified in Figma per latest design report.
- [x] **A.05** — Approve empty-library onboarding.

## Phase B — Frontend foundation (4/4)

- [x] **B.01** — Create the React + TypeScript + Vite project locally. — Completed 2026-12-11, per user scaffolding report; build and dev server passed.
- [x] **B.02** — Establish feature-based folders and routing.
- [x] **B.03** — Define colour, spacing, typography and responsive design tokens.
- [x] **B.04** — Build the desktop sidebar and Android-sized bottom navigation.

## Phase C — Visual components (5/6; C.01 partial)

- [ ] **C.01** — Create reusable buttons, inputs, status controls and cover cards. **Partial.** Shared buttons, native labeled fields, status controls and cover cards passed browser checks. The five phases improved validation, focus and cover fallbacks. Verify spoken names, values, states and errors with TalkBack. ADR-023 accepts native controls. Separate generic field and badge APIs were not delivered or counted as a new requirement.
- [x] **C.02** — Build the responsive cover gallery and filter bar. Phase 2 verified gallery/list switching, combined filters, sorting, query retention, clearing and keyboard focus. Phase 5 covered narrow layouts, long titles and enlarged text.
- [x] **C.03** — Build empty Home, Library and Wishlist screens. Phases 1–2 simplified first-book prompts and shelf actions. Phase 5 checked empty and populated Home, Library and Wishlist in both themes.
- [x] **C.04** — Build Book Details and the manual Add/Edit form. Phase 3 verified title-only save, editing, optional sections, validation focus, cover changes, edition review and draft recovery. The mobile action overlap was corrected and retested.
- [x] **C.05** — Create missing-cover, loading and error-state components. Existing loading states and cover fallbacks were verified in the [component review](docs/progress/C05_C06_PROGRESS.md). Phases 1–5 covered missing artwork, retry, failed saves, offline recovery and consistent missing-book and unknown-page screens.
- [x] **C.06** — Build the basic Settings screen. Phases 4–5 verified labeled Light, Dark and System controls, account and password changes, import/export, sync and offline access with local Supabase. The theme transition contrast issue was fixed and retested.

## Phase D — Verification (5/6; D.03 partial)

- [x] **D.01** — Test the recommended desktop, tablet and Android viewport sizes. — 252 browser cases at nine asserted viewport sizes in Light/Dark; 28 additional landscape cases. Physical Android remains separate under D.03.
- [x] **D.02** — Check long titles, missing covers and layout overflow. — Passed including 56 asserted 200% root-text cases and native Chrome 200%/400% zoom review. Physical-device OS text scaling remains outside this browser scope.
- [ ] **D.03** — Verify keyboard navigation, touch targets and colour contrast. **Partial.** Keyboard workflows, measured 44px targets and contrast checks passed. The final web review recorded 682 automated accessibility scans with no violations under the selected rules. The optimized APK passed ten automated checks across five screens in both themes on Android 16. Spoken reading order, focus and announcements on the revised build remain unverified.
- [x] **D.04** — Verify the initial library contains zero books. — Fresh empty Home verified; dedicated live test returned to zero books/zero drafts after reload.
- [x] **D.05** — Review the visual prototype before introducing persistence. — Current functional browser prototype reviewed; Figma matching excluded at owner's request. No release or persistence implementation approval implied.
- [x] **D.06** — Update the decision log and milestone progress notes. — ADR-022 and shared-component/Phase D evidence recorded.

## Decision log — 2026-12-11

Source: user-supplied Product Design & UI/UX Global Progress Update. Approvals are reported by the user; implementation and Figma artifacts not independently verified.

- DEC-01–08: Folio; Bookshelf Option B logo; Cover Gallery + Editorial Library; forest green; Playfair Display + Inter; Lucide; Light/Dark/System; daylight and moonlit illustrated sidebar.
- DEC-09–10: Home, Library, Discover, Wishlist, Settings; collapsible desktop sidebar, tablet rail, Android bottom navigation; contextual Add Book.
- DEC-11–12: Hardcover primary, Google Books fallback, manual entry final fallback; API-first Add Book; title/author/ISBN search; duplicate detection, edition review, server-side credentials.
- DEC-13: Private rule-based Discover in V1, explanations included; AI deferred. Weights: genre 30%, author 25%, series 20%, community rating 15%, popularity 5%, recency 5%. Start with Want to Read, then other unread books and optional search.
- DEC-14: Android ISBN scanner in V1; on-device camera processing, validation, duplicate checks, lookup fallback, manual ISBN entry and review.
- DEC-15: Annual Reading Goal counts each active Read book once with a finish date in the current year through today. Archived books are excluded.
- DEC-16–22: Read-only offline browsing; High/Normal/Low purchase priorities; pages and percentage progress; independent ownership and reading; empty initial inventory; CSV and JSON portability; private collection and minimal explicit metadata requests.
- Other approved behaviour: one logical book record; separate book and series wishes; mark as owned with undo; ratings, private notes and optional dates; edition selection, reviewed refresh, archive/restore; no fabricated metadata.

## Milestone progress

- M0: Completed — design baseline and stack approved; remaining runtime/device verification tracked below.
- M1: Frontend foundation and browser prototype verified; practical design deviations accepted under ADR-023. V31 closes C.02–C.06. Spoken control verification remains open under C.01 and D.03.
- M2–M4: Local backend foundation and authentication/persistence implemented and verified. Original milestone boundaries are not mapped to these implementation slices; full milestone closure is not claimed.
- M5: Provider strategy implemented for Hardcover-first lookup and Google Books fallback. Live providers, responsive/accessibility checks, shared quotas, saved attribution, reviewed refresh and equivalent-ISBN checks verified locally; hosted release remains open.
- M6–M7: Hosted test deployment complete. Physical Android testing passed. Wider release and spoken accessibility remain open.

## Current implementation status (outside the baseline 21-task denominator)

- [x] Private Supabase schema, row-level security, generated types and typed library repository.
- [x] Local email/password authentication, session restoration/refresh and sign-out.
- [x] Persistent library reads/writes, version conflicts with draft retention, account isolation and ownership undo.
- [x] Authenticated Hardcover-first catalogue lookup with Google Books fallback and manual entry.
- [x] Edition review and explicit draft application; preserve private notes and collection state.
- [x] Server-only provider secrets, timeouts and atomic per-account search budget.
- [x] Live Hardcover ISBN/title and Google fallback adapter verification; authenticated function and anonymous-denial checks.
- [x] Browser edition selection, draft replacement cancellation/confirmation and save/reload verification; disposable data removed.
- [x] Metadata responsive/enlarged-text and accessibility acceptance; live empty/error/manual fallback and broader coverage samples.
- [x] Provider-wide minute/day quotas and burst/refill enforcement, including per-request reservations across accounts/workers.
- [x] Saved source attribution and edition identity; reviewed Edit Book refresh with genre/series mapping.
- [x] Equivalent ISBN-10/13 duplicate prevention in the UI/database, including archived books; no automatic merge.
- [x] Opt-in provider covers, private uploads, source attribution, failed-image recovery and [backup policy](docs/progress/COVERS.md).
- [x] Local email recovery, password changes and draft-safe session recovery.
- [x] Local archive/restore, separate series wishes, CSV and JSON export, reviewed import and transaction rollback. See [verification and file format](docs/progress/RECOVERY_AND_COLLECTION.md).
- [x] [Read-only offline browsing](docs/progress/OFFLINE_BROWSING.md), private cache lifecycle, cross-tab sign-out and reconnect refresh.
- [x] [Private Discover recommendations and annual reading goals](docs/progress/DISCOVER_AND_GOALS.md), including explanations, reviewed catalogue addition, account isolation and offline browsing.
- [x] [Android debug APK, unsigned release bundle and on-device ISBN scanning](docs/progress/ANDROID_DELIVERY.md) verified locally with an emulator.
- [x] Confirm signup email delivery, the Folio redirect and successful sign-in with the built-in sender.
- [x] Configure Brevo SMTP and verify the hosted settings.
- [x] Confirm Brevo recovery email delivery to Gmail and the Folio password screen.
- [x] Enable [daily encrypted local backups and monitoring](docs/progress/BACKUPS_AND_MONITORING.md), verify recovery and test Brevo alerts.
- [ ] Complete spoken TalkBack and release signing checks.

Evidence: [Supabase integration](docs/progress/SUPABASE_INTEGRATION.md), [metadata lookup](docs/progress/METADATA_LOOKUP.md), [metadata hardening and retention](docs/progress/METADATA_HARDENING.md), [ADR-024](docs/adr/ADR-024.md).

## Implementation record through V30

1. **Metadata acceptance and hardening — complete locally.** 48 responsive/text-scale cases and eight Light/Dark axe scans pass. Live empty/provider-rejection/manual fallback and catalogue samples verified. Provider policies reviewed; global minute/day quotas and burst token buckets enforced before outbound requests.
2. **Metadata retention and refresh — complete locally.** Saved source/edition ID/time/snapshot, per-field reviewed refresh, genre/series mapping, equivalent ISBN-10/13 identity, version conflicts and private-field retention verified. Existing equivalent duplicates abort migration for explicit review; no automatic merge.
3. **Add covers — complete locally.** Hardcover and Google Books links, private uploads, attribution, replacement, removal and retry verified. [Backup and restore policy](docs/progress/COVERS.md) documented. The Mac job backs up private uploads and reports unreferenced covers.
4. **Authentication recovery — complete locally.** Email reset, current-password verification, offline controls and same-account draft recovery verified in Chrome with responsive and axe checks. OAuth and account deletion remain separate.
5. **Collection management and portability — complete locally.** Archive/restore, CSV and JSON export, validated import review, duplicate and rollback handling and separate private series wishes verified. [Evidence and limits](docs/progress/RECOVERY_AND_COLLECTION.md).
6. **Durable read-only offline browsing — complete locally.** Production app files and account-isolated IndexedDB snapshots support offline startup with a restorable session. Automatic reconnect and manual refresh verified, including failed sync and sign-out cleanup. Realtime deferred. [Evidence and limits](docs/progress/OFFLINE_BROWSING.md).
7. **Discover and Reading Goal — complete locally.** Owner-confirmed rules, on-device ranking, explanations, optional search, annual targets, active-book counts and offline access verified. [Rules and evidence](docs/progress/DISCOVER_AND_GOALS.md).
8. **Android delivery and ISBN scanning — verified on emulator and phone.** Provisional package ID `app.folio.personallibrary`. Built the debug APK and unsigned release AAB. Verified camera permission, cancellation, denial, manual fallback, scan, live lookup, save and duplicate handling on an Android emulator. Real barcode scan, lookup, save, duplicate detection, offline reload, reconnect and sign-out cleanup passed on Android 16. [Evidence and setup](docs/progress/ANDROID_DELIVERY.md).
9. **Hosted deployment complete for restricted testing.** [Release evidence](docs/progress/HOSTED_RELEASE.md). Applied eight migrations, deployed secrets and metadata lookup, configured Supabase Auth and published GitHub Pages. Verified account isolation, private covers, confirmation and recovery links, offline reload, Hardcover and Google Books fallback, JSON and CSV restoration, duplicate rejection and quota reporting. Hosted Android debug APK and unsigned AAB verified.

## V31 review — 2026-12-19

The [five-phase report](docs/progress/WEB_DESIGN_REVIEW_PLAN.md) and [visual comparison](artifacts/web-review/comparison.html) support five closures since V30, moving the baseline from 14/21 to **19/21**. This review applies the agreed [practical design direction](docs/adr/ADR-023.md) to the working screens. Exact replication of static Figma layouts and optional logo or sidebar artwork do not block these closures.

Phase 5 covered 11 viewport sizes in both themes at 100% and 200% root text. The [layout results](artifacts/web-review/results.json) cover 1,232 fixture combinations and the [axe results](artifacts/web-review/axe.json) cover 616 scans. The report records another 132 connected layouts and 66 connected scans. These totals measure web coverage. Spoken feedback requires a separate check.

### Next action — one physical Android TalkBack session

Use a build containing the revised screens. Record the device, build, results and any fixes in the [Android delivery log](docs/progress/ANDROID_DELIVERY.md).

- **C.01 — Controls.** Listen to button and cover-card names, field labels, required and disabled states, selected filters and reading status. Submit an empty title and confirm TalkBack announces the error and identifies the field.
- **D.03 — Navigation and feedback.** Swipe through navigation, Library, Discover, Add/Edit, Details, Wishlist and Settings. Check focus after opening sections, saving, undoing and returning. Listen for loading, save, error, retry and offline announcements. Retest any failures before closing the relevant item.

### Separate release follow-up

The [restricted deployment](docs/progress/WEB_ANDROID_RELEASE_V31.md) now includes all five phases. Sign and test the Android release on a physical device before wider distribution. Keep an independent encrypted backup and preserve its recovery key separately. The hosted web and Android builds now pass the default Vite chunk-size threshold. Repository formatting and import-order findings remain maintenance work outside the 21 tasks.

## Historical record through V30

Earlier counts, proposed subtask mappings and next-action notes below describe their original review dates. The V31 checklist above takes precedence.

## Scaffolding update — 2026-12-11

Source: user-supplied Project Scaffolding Progress Update; reported evidence, not independent repository inspection. Initialization 6/7 (85.7%); separate from then-baseline 4/21 (19.0%). No technical blockers reported.

### Technical decision log

- ADR-001: React + TypeScript + Vite accepted.
- ADR-002: pnpm 11.24.0 accepted and pinned.
- ADR-003–004: React Compiler and development Vite DevTools reported verified.
- ADR-005–006: Flat single repository and native Vite path resolution with @/ reported implemented/verified.
- ADR-007–008: Biome formatting/import sorting, ESLint linting, tabs and double quotes; Biome linting disabled.
- ADR-009: Explicit strict TypeScript — pending inspection.
- ADR-010: Exclude environment files except .env.example — reported verified; template content still needs review.
- Environment: VS Code, WezTerm; Node 26.15.0, Git 2.51.0, Vite 8.4.2, Biome 2.6.10 reported verified; React 19.3.x, TypeScript 6.0.x, ESLint 10.x declared.

### Reported verification

- pnpm check:fix, check, lint, typecheck, build and dev passed.
- Alias resolution, required Git file visibility and 10/10 exclusion checks passed. React Compiler Memo badge and Vite DevTools user-confirmed.
- Editor extension installation, strict TypeScript configuration, environment template contents and initial commit remain unverified.

### Initialization closeout (separate from baseline)

- [ ] Run final quality checks.
- [ ] Stage application files.
- [ ] Review staged files for credentials and private data.
- [ ] Create initial application commit.
- [ ] Verify clean Git working tree.
- [ ] Push baseline commit if desired (optional).

B.02 remains pending: flat repository structure is not feature-based routing. B.03 remains pending: approved visual specifications are not implemented design tokens. A.02/A.03/A.05 retain prior design approval; A.04 remains partial; A.01 subsequently closed by stack v2.0 approval. No credit for starter build toward prototype verification.

## Technical planning reconciliation — 2026-12-11 (version 4)

Source: user-supplied Technical Planning & Development Environment report. This report describes pre-scaffolding state; preserve subsequent scaffolding evidence and design approvals. A.01 completed; baseline 5/21 (23.8%). A.04 partial; 15 pending. No other task closed.

### Approved stack v2.0

- Frontend: React 19, TypeScript, Vite 8, Rolldown, React Compiler.
- UI: Tailwind CSS v4, shadcn/ui, Base UI, Lucide React, Storybook.
- Application: TanStack Router, TanStack Query, React Hook Form, Zod 4.
- Backend: Supabase PostgreSQL, Auth, Storage, CLI, generated TypeScript types.
- Mobile: Capacitor 9.
- Tooling: pnpm, Biome, supplementary ESLint, Git, GitHub Actions.
- Testing: Vitest, React Testing Library, Playwright.
- Approval only; complete dependency compatibility and installation unverified. TanStack Router and Tailwind replace original React Router and CSS Modules proposals. Existing ADR-001–010 retained.

### Reported environment readiness

- macOS 27.2.1 Apple Silicon ARM64; 16 GB memory; 232 GiB available storage.
- Node.js 26.15.0, npm 11.21.3, pnpm 11.24.0, nvm 0.40.5 (retained over fnm), Git 2.51.0, Homebrew 7.0.7, VS Code 1.147.0, GitHub CLI 2.102.0.
- Git identity, GitHub CLI auth and SSH connectivity reported verified. Java and ADB available; Android Studio/SDK unverified. Full Xcode, Supabase CLI/container runtime, some editor extensions pending/deferred.

### Reconciliation and blockers

- Figma usage limit reported blocking remaining design screens; current allowance and editable deliverables unverified. Not a blocker for independent frontend scaffolding.
- Preserve approved navigation, palette, typography and metadata strategy (Hardcover primary, Google Books fallback, manual fallback) from design update; older pending decisions do not undo them. Provider validation remains open.
- Preserve verified local scaffold, Git remote tracking and starter build from scaffolding report; private repository visibility, initial commit and clean working tree not confirmed.
- Preliminary architecture, domain model, database schema and routing plan are not implemented features. ADR files not confirmed committed.
- Open: package identifier, hosting, auth method, Android distribution, optional iOS scope, repository conventions, provider/scanner compatibility. Reading Goal and cold-start rules resolved in step 7.
- Next: initialization closeout (final checks, staged file privacy review, initial commit, clean tree; optional push), then B.02. A.04 was subsequently closed by the design baseline update below. Revise roadmap for approved V1 scope before expanding baseline denominator.

### Progress history (report ingestion order)

- Initial: 0/21 (0%).
- Design approval: 3/21 (14.3%).
- Scaffolding: 4/21 (19.0%).
- Technical stack approval reconciliation: 5/21 (23.8%).

## Figma design baseline reconciliation — 2026-12-11 (version 5)

Source: user-supplied Product Design & UI/UX update. A.04 closed; A.02, A.03, A.05 reconfirmed; A.01 remains closed based on prior stack approval. Phase A 5/5, Phase B 1/4, Phase C 0/6, Phase D 0/6. Baseline 6/21 (28.6%).

- Evidence: https://www.figma.com/design/HwGIswDMqq6iAnFTYLnHks?node-id=14-11492
- Reported: 234 desktop/Android screen-state frames, 10 responsive references, 7 component variant sets; light/dark themes, editable illustrations, design tokens and reusable controls.
- Recovery flows: authentication, save conflicts, imports, metadata lookup and Android scanning. 2,050 navigation actions checked with zero unresolved destinations; all 42 added edge cases reachable. 4,226 opaque contrast pairs checked with zero failures after corrections; no linked targets below 44 × 44. Representative narrow, intermediate and enlarged-text layouts reviewed.
- Starter rejected variable-driven actions; inputs, filters, sorting and status changes are fixed click-through examples, not persistent state. Live services, device behaviour and production exports unverified. Earlier Figma screen-completion blocker no longer blocks baseline implementation; variable-action limitation remains.
- B.03–B.04 and C.01–C.06 remain pending implementation; D.01–D.03 design checks do not replace runtime responsiveness, long-title, keyboard or assistive-technology checks; D.04–D.05 require actual empty startup and running app review; D.06 reserved for prototype closeout.
- Next: verify initialization closeout, then B.02 feature folders and TanStack Router, followed by B.03 and B.04.
- Progress history: Figma baseline completion 6/21 (28.6%), +4.76 percentage points. All evidence is reported, not independently inspected in this tracker.

## Frontend foundation reconciliation — 2026-12-12 (version 6)

Source: user-supplied Frontend Foundation progress report. B.02–B.04 closed; initialization reported 7/7, foundation 12/12, environment complete. Baseline 9/21 (42.9%), +14.29 percentage points from 6/21. Separate development milestone count reported 3/10, not total release effort. Initial commit confirmed; clean working tree, privacy review and optional push not separately evidenced. No reported active blockers. Prior sections are historical snapshots.

### Current architecture and ADRs

- ADR-011: React Router declarative BrowserRouter, superseding TanStack Router for current implementation.
- ADR-012: CSS Modules, plain CSS and CSS custom properties, superseding Tailwind for current implementation.
- ADR-013: Feature-based architecture, directories on demand.
- ADR-014: Biome formatting on save, Prettier disabled in workspace; Biome general linting and React-specific ESLint checks supersede earlier linting split.
- ADR-015: pnpm quality-check consolidated gate, reported passed.
- ADR-016: Locally bundled Fontsource variable Playfair Display and Inter.
- ADR-017: Light/Dark/System device-local theme preference.
- ADR-018: 1024px desktop breakpoint.
- ADR-019: Sticky desktop sidebar, fixed mobile bottom navigation; initial safe-area CSS.
- ADR-020: Discover-first addition, manual fallback.
- React, TypeScript, Vite, React Compiler, pnpm and Lucide React retained. Supabase and Capacitor planned, not implemented. shadcn/ui, Base UI, Storybook, TanStack Query, React Hook Form, Zod and testing libraries require reconfirmation; no installation assumed. Earlier stack v2.0 remains historical, not a current implementation mandate.
- Foundation fixes: formatter conflict, overlapping focus outlines, sidebar footer placement, missing CSS Module class, duplicated sidebar CSS and mobile-first visibility. Routes and placeholder screens, theme controls and foundation regression checks reported verified; feature functionality not verified. No independent repository audit.
- Earlier approved branding, Figma design baseline and metadata strategy remain in force; newer report's pending design/provider decisions do not reopen these automatically. Reconcile sticky vs illustrated/collapsible sidebar and tablet rail during implementation. Package identity, auth, hosting, distribution and production assets remain open. Full runtime accessibility, Android, backend, feature tests and release verification pending.

### Prototype subtask mapping (proposed; 1/16)

These tracking IDs supplement, not replace, the baseline. Parent tasks close only when all original acceptance criteria are met.

- [x] C.01.1 — Reusable UI conventions (approved and documented).
- [ ] C.01.2 — Buttons and icon buttons (implementation and recorded browser checks verified; exact Figma visual acceptance pending).
- [ ] C.01.3 — Form controls and search inputs.
- [ ] C.01.4 — Badges and status indicators.
- [ ] C.05.1 — Page headers and empty states.
- [ ] C.05.2 — Cover component and placeholders. — Missing/failed/available-source behavior and source recovery implemented and checked; visual acceptance pending.
- [ ] C.02.1 — Book cards and responsive gallery (also supports C.01).
- [ ] C.02.2 — Compact book list and filter controls.
- [ ] C.03.1 — Home. — Functional manual/session prototype implemented; exact visual acceptance pending (see C.03–C.04 report).
- [ ] C.03.2 — Library. — Functional manual/session prototype implemented; exact visual acceptance pending (see C.03–C.04 report).
- [x] EXT.01 — Discover implemented and verified locally (outside baseline denominator).
- [ ] C.03.3 — Wishlist. — Functional manual/session prototype implemented; exact visual acceptance pending (see C.03–C.04 report).
- [ ] C.04.1 — Book Details. — Functional manual/session prototype implemented; exact visual acceptance pending (see C.03–C.04 report).
- [ ] C.04.2 — Book review/edit forms, including manual entry. — Functional manual/session prototype implemented; exact visual acceptance pending (see C.03–C.04 report).
- [ ] C.06.1 — Settings. — Basic screen implemented and recorded theme/mobile/axe checks passed; visual acceptance pending.
- [ ] D.01–D.03 — Visual consistency, responsive and accessibility verification.
      Additional required acceptance work: loading/error/offline states, D.04 zero inventory, D.05 running prototype review, D.06 final documentation. Foundation checks alone do not close these tasks.

### Progress history additions

- 2026-12-12: Frontend foundation complete, 9/21 (42.9%).
- Next task at version 6: C.01.1. M0 complete; M1 foundation complete, prototype pending; M2–M7 implementation pending (M5 provider strategy approved).

## Storybook closeout reconciliation — 2026-12-16 (version 7)

Source: owner approvals and verification reports in this conversation; initial supplied configuration and earlier successful build logs. Final commit hash and final repository files not independently inspected.

- C.01.1 approved/documented on 2026-12-12; Storybook deferral superseded by approval on 2026-12-13. Prototype mapping 1/16 (6.25%). Baseline remains 9/21 (42.9%); no new parent task closed.
- ADR-021 (next available ID in supplied v6; local ID availability not independently verified): Storybook 11.0.5 React + Vite, development-only, typed stories co-located with components, shared CSS/fonts, Light/Dark/System root-attribute theme selection, eight viewport presets including 1023/1024px, Docs and A11y, WCAG 2.2 AA target plus 44px interaction minimum. Keep both build gates and separate ignored storybook-static output. Automated runner, visual regression, Chromatic, hosted Storybook and Figma integration deferred. Supersedes Storybook deferral only; ADR-011–020 remain in force.
- Storybook setup 8/8 owner-verified: installation, configuration, CSS/fonts, themes, viewport checks, accessibility diagnostics, permanent Foundations/Design Tokens story with dynamic hex values, starter cleanup, final builds and local commit. No new inventory or deployment claimed.
- Active environment during installation: Node 22.23.1, pnpm 11.24.0; earlier build Vite 8.4.2. Preserve historical environment records. pnpm esbuild permission and Storybook Git exclusion confirmed. Earlier large-chunk warning non-blocking. React Compiler optimisation inside stories not separately verified.
- C.01.2 remains in progress; next implement and verify Button/IconButton. D.01–D.06 remain pending; Storybook setup does not establish application responsiveness, WCAG compliance or Android functionality. M1 prototype underway; M2–M7 implementation pending. No active blockers reported.

## C.01.2 verification reconciliation — 2026-12-16 (version 8)

Status: partially complete. Implementation and recorded desktop browser checks verified; full closure withheld because exact Figma matching remains unverified. This section supersedes earlier C.01.2 next-action/status snapshots above. No new parent task closed; baseline stays 9/21 and proposed prototype mapping stays 1/16 fully closed.

- [x] Correct Button size-class bug; IconButton inherits corrected size handling.
- [x] Add typed Button/IconButton stories for variants, sizes, disabled/loading states, icons, long labels and interactions; restore the 1024px Storybook preset.
- [x] Verify Light/Dark keyboard activation, accessible names/pressed states, visible focus, disabled semantics and Tab exclusion.
- [x] Inspect Storybook axe results for checked variants/sizes and disabled/loading stories in both themes: zero violations and zero inconclusive results.
- [x] Verify reduced-motion emulation in both themes: transitions 0s and spinner animation none; default motion restores 0.12s transitions and spinner animation.
- [x] Measure targets at 100% Chrome zoom in both themes: Button heights 44/48/56 CSS px across five variants, IconButton 44×44/48×48/56×56; loading targets also pass 44px minimum.
- [x] Verify loading-transition focus: native disabling blurs the initiating control, Tab reaches the next enabled control, and completion does not steal focus. Focus retention/restoration is not implemented or claimed.
- [x] Pass local Biome, ESLint, TypeScript, application build, Storybook build and diff checks using installed binaries.
- [ ] Reconcile exact Figma radius, padding, typography, disabled colours and additional variants/sizes against detailed design context; blocked by Starter MCP quota. Current styles are not certified as a visual match.
- [ ] Verify screen-reader spoken loading announcements and native form/ref integration. Current evidence covers accessibility-tree semantics and keyboard examples.
- [ ] Verify physical-device/touch behaviour under Phase D; desktop CSS-pixel measurements are not a device test.

Evidence: [C.01.2 component progress and browser results](docs/progress/C01_2_BUTTON_PROGRESS.md). No full WCAG certification, design waiver, commit or deployment is implied. Figma verification remains a C.01.2 closure condition; broader device checks remain Phase D work.

## Next implementation — C.01.3

1. Reconcile Figma Input and Form field states when design access is available; flag unavailable visual evidence rather than guessing approved values.
2. Build FormField and Input first, then Textarea, Select and SearchInput as required. Reuse native elements, existing CSS Modules, tokens, fonts and Button/IconButton; introduce no form framework by default.
3. Support visible associated labels, stable IDs, help/error descriptions, required/invalid/disabled/read-only states, native attributes/refs and controlled values. Preserve unknown metadata as empty; keep domain rules out of shared controls.
4. Add typed co-located stories for default, focused, filled, error, disabled/read-only, long text and search/clear behaviour. Provide accessible names for icon actions and 44px targets.
5. Verify Light/Dark, keyboard order, error associations, narrow widths, enlarged text, reduced motion and accessibility diagnostics; run both build gates. Plan integration-level error-summary focus and live announcements for the Add/Edit form under C.04.2.

## C.03–C.04 implementation reconciliation — 2026-12-16 (version 9)

Owner prioritized C.03 through C.04 over the earlier sequential component plan. Functional Home, Library, Wishlist, Book Details and manual Add/Edit flows now share an empty-initialized in-memory library. Supporting components and fictional Storybook examples were added as needed. Seven domain tests and local quality/build checks pass; browser review covered add/edit/draft/error/search/list/ownership-undo flows and representative 320px Light/Dark layouts. Exact Figma visual matching remains blocked by the Starter MCP quota, even after retry. C.03/C.04 are partial pending that acceptance; baseline remains 9/21 fully closed. No backend, persistence, full Discover, native Android, Reading Goal or Phase D closeout is claimed. See [full evidence and remaining scope](docs/progress/C03_C04_PROGRESS.md).

## C.05–C.06 implementation reconciliation — 2026-12-16 (version 10)

Missing/failed cover handling, real route-loading fallback, isolated page-error recovery and an offline notice/read-only guard are implemented. Basic Settings includes working Light/Dark/System controls, session counts, manual-entry/library links and honest availability information for account, metadata, data portability and offline services. Browser verification covered error recovery/focus, cover source recovery, mobile themes and draft retention across offline/reconnect. Five representative stories each passed axe in both themes with zero violations/inconclusive results; local code/build checks and seven domain regression tests pass. Figma still reports the Starter MCP quota limit, so C.05/C.06 are partial pending exact visual acceptance. Baseline remains 9/21 fully closed, four partial and eight pending. Phase D and unimplemented production services remain open. See [complete results and limits](docs/progress/C05_C06_PROGRESS.md).

## Shared components and Phase D reconciliation — 2026-12-16 (version 11)

The owner requested shared-component verification followed by Phase D, excluding Figma matching. Added full-prototype stories using the real router/provider with Storybook-only fictional fixtures, plus native form/ref, status and long-header cases. Fixed small plain-link targets, missing/skipped headings, form-border and dark danger contrast, enlarged-text min-content overflow, Details column reflow, shrinking theme controls, navigation clearance and the mobile align-items typo. ADR-022 records fixed desktop navigation, measured mobile navigation and content-container reflow; it supersedes the earlier sticky-sidebar decision only.

The corrected single-tab browser run passed 252 asserted viewport cases, 56 cases at 200% root text and 28 landscape cases. Sixty full-page/shared-story theme combinations reported zero axe violations and zero inconclusive results. Native form/ref integration, keyboard validation focus, draft recovery, add/edit/progress, search recovery, list mode, theme controls and ownership undo were checked in the browser. The dedicated live test was reset to zero books and zero drafts. An intermediate wrong-tab viewport run was discarded, not counted.

D.01/D.02/D.04/D.05/D.06 close for this browser scope; D.03 remains partial for speech, physical Android and unverified native emulation/zoom checks. C.01/C.02 now have recorded functional verification but remain partial, along with C.03–C.06, against full visual/component/device acceptance. Baseline becomes 14/21, seven partial, no wholly pending parent tasks; this is prototype tracking, not V1 release completion. Milestone M1 has a browser-verified prototype; production/assistive-device acceptance remains open. M2–M7 implementation remains unchanged.

See [complete evidence, fixes and limits](docs/progress/SHARED_COMPONENTS_PHASE_D_VERIFICATION.md). Figma matching is deferred, not waived. No persistence, provider service, commit, push or deployment is claimed.

## Native browser checks follow-up — 2026-12-17 (version 12)

Completed the requested remaining browser checks through native Chrome controls. A development-only Browser environment story exposes the real media preference, computed loading animations/transitions, viewport and online state without injecting production controls. In Light and Dark, reduced motion disabled the page spinner, four skeleton pulses, Button/IconButton spinners and button transitions; removing the override restored normal animations and transitions.

Real DevTools Offline mode retained an edit draft, disabled form/status/ownership writes and preserved cached Wishlist/Details browsing. No throttling restored editing with the same text, which saved into the existing record. A full offline reload produced ERR_INTERNET_DISCONNECTED, confirming the documented lack of persistent offline startup. Reconnecting and reloading restored Settings with zero books and zero drafts.

Native Chrome zoom controls confirmed 200% and 400% on the live app. Home, Library, Wishlist, Discover and Settings navigation worked in both themes at both zoom levels. Details/Edit controls, end-of-page clearance and required-field validation focus were reviewed at enlarged zoom; 400% gave a 360px-wide browser content viewport. These are native browser zoom checks, separate from the earlier root-text matrix, and are not an automated all-state zoom matrix.

Normal connectivity/motion were restored, along with the original 90% browser zoom and Dark theme. Temporary measurement/live-test tabs were closed. D.03 remains partial only for physical Android and spoken screen-reader acceptance within the requested scope; the baseline remains 14/21. Figma matching stays deferred. See the follow-up section in docs/progress/SHARED_COMPONENTS_PHASE_D_VERIFICATION.md. No production behavior, dependency, persistence, commit or deployment was added.

## Supabase connection — 2026-12-17

Main app now uses Supabase email/password Auth and the private library repository.
Add/Edit, detail status changes and Wishlist ownership/undo await persisted writes.
Account changes clear in-memory books/drafts; Storybook retains a separate memory
provider. Local browser checks covered saved-book reload, empty second-account
inventory, two-tab stale-edit rejection with draft retention and cross-tab sign-out.
22 database tests, HTTP/repository/SDK checks, seven domain tests, TypeScript,
ESLint and application/Storybook builds pass. Local development connection only;
no hosted project or release deployment. This supersedes session-only statements
for the main app; historical prototype reports remain unchanged. Baseline UI
acceptance counts are unchanged. See [evidence](docs/progress/SUPABASE_INTEGRATION.md).

## Metadata lookup — 2026-12-17

Added authenticated Hardcover-first/Google Books fallback lookup, edition review
and explicit draft application to Add Book, with server-only secrets, timeouts
and database-backed per-account request limits. Local migration and 28 SQL tests
pass; provider/domain and handler fixture tests pass. Both credentials and the
focused live desktop workflow are now verified (see follow-up below). Provider-wide
quotas, broader coverage and responsive acceptance remain pending. No hosted deployment
or UI acceptance-count change. See [evidence](docs/progress/METADATA_LOOKUP.md).

### Live metadata follow-up — 2026-12-17

Owner configured both server credentials. Real Hardcover ISBN/title queries,
Google fallback adapter and authenticated local Edge Function passed. Browser
edition review, cancel/accept draft replacement, explicit save and reload retained
metadata and private notes. Anonymous invocation denied; lookup alone saves no
books. Disposable accounts/books removed and browser signed out. Broader provider
coverage, quotas and responsive acceptance remain open. See metadata evidence.

## Metadata hardening and retention — 2026-12-17 (version 17)

Completed the first two v16 next steps. Added shared minute/day and burst quotas,
private source/edition attribution, selectable reviewed refresh and equivalent
ISBN-10/13 uniqueness. Live browser refresh/save/reload retained unchecked metadata
and private reading fields. Forty-nine SQL tests, 24 domain/provider/review tests,
four handler tests, real backend/provider checks, 48 layout/text-scale cases and
eight axe scans pass. Local migrations applied; generated types updated. Disposable
accounts/books removed; browser signed out. Provider policies/scopes reviewed using
the live documentation. No hosted deployment or baseline parent-task closure.
See [full evidence](docs/progress/METADATA_HARDENING.md).
