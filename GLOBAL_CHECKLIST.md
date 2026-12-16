# Folio — Global Checklist

Last reviewed: 2026-12-16
Progress: 9/21 (42.9%); 0 partial, 12 pending
Version: 7
Current phase: A and B complete; C — Visual components in progress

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

## Phase C — Visual components (0/6)
- [ ] **C.01** — Create reusable buttons, inputs, status controls and cover cards.
- [ ] **C.02** — Build the responsive cover gallery and filter bar.
- [ ] **C.03** — Build empty Home, Library and Wishlist screens.
- [ ] **C.04** — Build Book Details and the manual Add/Edit form.
- [ ] **C.05** — Create missing-cover, loading and error-state components.
- [ ] **C.06** — Build the basic Settings screen.

## Phase D — Verification (0/6)
- [ ] **D.01** — Test the recommended desktop, tablet and Android viewport sizes.
- [ ] **D.02** — Check long titles, missing covers and layout overflow.
- [ ] **D.03** — Verify keyboard navigation, touch targets and colour contrast.
- [ ] **D.04** — Verify the initial library contains zero books.
- [ ] **D.05** — Review the visual prototype before introducing persistence.
- [ ] **D.06** — Update the decision log and milestone progress notes.

## Decision log — 2026-12-11
Source: user-supplied Product Design & UI/UX Global Progress Update. Approvals are reported by the user; implementation and Figma artifacts not independently verified.

- DEC-01–08: Folio; Bookshelf Option B logo; Cover Gallery + Editorial Library; forest green; Playfair Display + Inter; Lucide; Light/Dark/System; daylight and moonlit illustrated sidebar.
- DEC-09–10: Home, Library, Discover, Wishlist, Settings; collapsible desktop sidebar, tablet rail, Android bottom navigation; contextual Add Book.
- DEC-11–12: Hardcover primary, Google Books fallback, manual entry final fallback; API-first Add Book; title/author/ISBN search; duplicate detection, edition review, server-side credentials.
- DEC-13: Private rule-based Discover in V1, explanations included; AI deferred. Weights: genre 30%, author 25%, series 20%, community rating 15%, popularity 5%, recency 5%. Cold-start rules pending.
- DEC-14: Android ISBN scanner in V1; on-device camera processing, validation, duplicate checks, lookup fallback, manual ISBN entry and review.
- DEC-15: Reading Goal in V1; rules pending.
- DEC-16–22: Read-only offline browsing; High/Normal/Low purchase priorities; pages and percentage progress; independent ownership and reading; empty initial inventory; CSV and JSON portability; private collection and minimal explicit metadata requests.
- Other approved behaviour: one logical book record; separate book and series wishes; mark as owned with undo; ratings, private notes and optional dates; edition selection, reviewed refresh, archive/restore; no fabricated metadata.

## Milestone progress
- M0: Completed — design baseline and stack approved; runtime verification outstanding.
- M1: Frontend foundation complete; visual prototype work underway; reusable component implementation pending.
- M2–M4: Not started.
- M5: Provider strategy approved; implementation not started.
- M6–M7: Not started.

## Outstanding work / scope additions (not included in baseline 21-task denominator)
- Production asset exports, runtime accessibility and stateful interactions remain unverified. See latest Figma baseline report below.
- Verify approved stack v2.0 compatibility; confirm auth, hosting and Android distribution.
- Validate Hardcover coverage, quotas, terms and series metadata; scanner plugin compatibility; name/trademark availability.
- Define cold-start recommendations, Reading Goal rules, purchase priority and percentage progress data model, preferences, and uploaded-cover backup strategy.
- Revise roadmap for Discover, API-first Add Book, Reading Goal and Android ISBN scanning; preserve privacy and manual fallback.

## Next action
Resume C.01.2 — Button and IconButton implementation and verification using the approved Figma baseline, existing CSS tokens and completed Storybook setup. C.01.1 is approved and documented. Storybook supporting setup is owner-verified 8/8. Proposed prototype mapping is 1/16 (6.25%); baseline stays 9/21. C.01.2 and C.01 remain open. D.06 remains pending until prototype closeout. No backend, Android package or application-specific feature completion verified.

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
- Open: package identifier, hosting, auth method, Android distribution, optional iOS scope, repository conventions, provider/scanner compatibility, detailed Reading Goal and cold-start rules.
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
- [ ] C.01.2 — Buttons and icon buttons (in progress; Storybook supporting setup complete).
- [ ] C.01.3 — Form controls and search inputs.
- [ ] C.01.4 — Badges and status indicators.
- [ ] C.05.1 — Page headers and empty states.
- [ ] C.05.2 — Cover component and placeholders.
- [ ] C.02.1 — Book cards and responsive gallery (also supports C.01).
- [ ] C.02.2 — Compact book list and filter controls.
- [ ] C.03.1 — Home.
- [ ] C.03.2 — Library.
- [ ] EXT.01 — Discover (scope addition, outside baseline denominator).
- [ ] C.03.3 — Wishlist.
- [ ] C.04.1 — Book Details.
- [ ] C.04.2 — Book review/edit forms, including manual entry.
- [ ] C.06.1 — Settings.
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
