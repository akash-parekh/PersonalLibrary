# Folio — Storybook tooling amendment

Date: 2026-12-13 (IST)
Source: Global Checklist v6, approved C.01.1 documentation and explicit user approval of Storybook adoption.

**Historical interim update:** Superseded for current status by `docs/progress/STORYBOOK_PROGRESS_REPORT.md` (2026-12-16) and Global Checklist v7.

## Decisions

- C.01.1 remains completed (approved and documented); Storybook deferral superseded by user approval.
- Storybook React + Vite, development-only, with docs, controls, themes, viewports and accessibility checks. Co-located stories replace disposable ButtonPreview. Reuse existing CSS Modules, semantic tokens and fonts.
- Automated browser testing, visual regression services and public deployment deferred. No production or Android packaging of Storybook.
- No canonical ADR number assigned; owner may assign one during reconciliation.

## Progress

- Baseline: 9/21 (42.9%), unchanged.
- Prototype subtasks: 1/16 (6.25%) including approved C.01.1 reconciliation.
- C.01.2: in progress; Storybook setup and Button/IconButton implementation and verification pending.
- C.01, C.01.3 and D.06 remain pending.
- D.01–D.03: Storybook supplements actual application verification; no acceptance credit yet.

## Evidence and limitations

Updated UI conventions generated. No installation, repository changes, compatibility tests, runtime verification or deployment performed. Global Checklist v6 remains unchanged; this report is for owner reconciliation. Exact Storybook version, peer dependencies, Vite configuration and generated files need local inspection.

## Next action

Verify baseline and published peer requirements; initialize Storybook with docs and a11y; integrate CSS/fonts, theme and viewport controls; verify both builds; then create Button and IconButton stories and complete C.01.2 acceptance.
