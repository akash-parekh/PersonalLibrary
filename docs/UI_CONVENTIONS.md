# Folio — Reusable UI conventions

- Task: C.01.1
- Milestone: M1 — Responsive visual prototype
- Status: Approved, 2026-12-12; Storybook tooling amendment approved 2026-12-13 (IST)
- Baseline: GLOBAL_CHECKLIST.md v7; user approval of C.01.1 conventions; Storybook closeout 2026-12-16

## 1. Architecture and scope

Retain React, TypeScript, Vite, React Compiler, React Router (BrowserRouter), CSS Modules, plain CSS, CSS custom properties, pnpm and Lucide React. Respect ADR-011–020. Do not introduce Tailwind, shadcn/ui or another component framework by default. Supabase and Capacitor remain planned.

Use three levels:

| Level                | Responsibility                                          | Examples                                    |
| -------------------- | ------------------------------------------------------- | ------------------------------------------- |
| Shared UI primitives | Generic presentation and native interaction             | Button, IconButton, Input, Badge            |
| Feature components   | Domain-specific presentation and behaviour              | BookCard, BookGallery, LibraryFilters       |
| Pages                | Compose components and coordinate route-level behaviour | Home, Library, Discover, Wishlist, Settings |

Pages may consume feature components and shared primitives. Feature components may consume shared primitives. Shared primitives must not depend on pages or book-specific features. Keep business rules outside generic UI.

## 2. File organisation

Suggested extension of the existing structure; reconcile with the actual repository before creating files. Create directories on demand (ADR-013).

```text
src/
  components/
    ui/
      Button/
        Button.tsx
        Button.module.css
        Button.stories.tsx
      IconButton/
      Input/
      Badge/
    shared/
      PageHeader/
      EmptyState/
  features/
    library/
      components/
        BookCard/
        BookGallery/
    home/
    discover/
    wishlist/
    settings/
  styles/
```

Do not create empty speculative directories. Keep tests and component-specific types near the corresponding component. Move genuinely shared types or domain logic into their appropriate existing shared locations when necessary.

## 3. Naming and exports

| Item                                    | Convention                | Example               |
| --------------------------------------- | ------------------------- | --------------------- |
| Component, directory and component file | PascalCase                | BookCard/BookCard.tsx |
| Component stylesheet                    | Component.module.css      | BookCard.module.css   |
| CSS class                               | camelCase                 | coverImage            |
| Props type                              | ComponentProps            | BookCardProps         |
| Hook                                    | camelCase with use prefix | useLibraryFilters     |
| Callback prop                           | on prefix                 | onBookSelect          |
| Local event handler                     | handle prefix             | handleBookSelect      |
| Test                                    | Component.test.tsx        | Button.test.tsx       |
| Story                                   | Component.stories.tsx     | Button.stories.tsx    |
| Feature directory                       | kebab-case                | import-export         |

Use named exports and explicit prop types. Use the existing @/ alias for cross-directory imports and relative imports for co-located files. Follow current Biome formatting and React-specific ESLint rules (ADR-014); use the consolidated pnpm quality-check gate (ADR-015).

## 4. Component API and composition

- Prefer native semantic HTML and preserve appropriate native attributes, event handlers and refs. Use React 19-compatible native prop types, such as ComponentPropsWithRef<"button">.
- Provide predictable defaults; native buttons default to type="button" unless explicitly used for submit/reset.
- Support className where useful for composition; avoid leaking internal styling or feature-specific props onto DOM elements.
- Use children for composable content. Use controlled props for parent-owned state and local state for isolated UI behaviour. Avoid redundant derived state.
- Use explicit unions for variants and sizes; keep APIs small. Do not add speculative abstractions or dependencies.
- Avoid blanket memo, useMemo and useCallback; React Compiler is already part of the reported foundation. Optimise only when justified.

### Shared prop vocabulary

| Prop      | Meaning                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------- |
| variant   | Visual purpose or emphasis                                                                        |
| size      | sm, md, lg when needed                                                                            |
| disabled  | Prevent interaction using native semantics when available                                         |
| isLoading | Pending operation, where relevant; communicate state accessibly and prevent duplicate submissions |
| className | External layout customisation                                                                     |
| children  | Composable content                                                                                |
| aria-*    | Appropriate native accessibility attributes                                                       |

Not every component needs every prop. Preserve accessible names during loading. Use native links for navigation rather than treating all links as buttons.

## 5. Visual variants and tokens

Initial button vocabulary: primary, secondary, ghost, danger. Primary is the main action; secondary is an alternative; ghost is low emphasis; danger communicates destructive intent. Proposed visual heights approved as conventions: sm 36px, md 44px, lg 48px. Actual interactive targets must be at least 44 x 44 CSS pixels, including small and icon-only controls; use layout/padding to achieve this without overlapping adjacent targets. If necessary, increase the rendered height.

These dimensions and variants are implementation starting points, not independently verified Figma specifications. Reconcile against the approved Figma baseline and existing B.03 tokens before implementation.

- Consume existing semantic CSS custom properties for colours, spacing, radius, typography, focus and other shared values. Do not create a duplicate token system or hard-code theme colours in components.
- Use CSS Modules for component styles; reserve global CSS for tokens, resets and shared foundation rules.
- Use locally bundled Playfair Display and Inter, Lucide React icons, and Light/Dark/System themes already established by ADR-016–017.
- Keep one component implementation across themes. Preserve the 1024px desktop breakpoint (ADR-018), responsive layout and safe-area behaviour (ADR-019).
- Retain cover-first editorial visual direction. Use consistent portrait cover frames (approximately 2:3), contain artwork without stretching, and provide readable missing-cover placeholders.

## 6. Accessibility and responsive behaviour

- Use native buttons, links, inputs and associated labels. Icon-only controls require an accessible name; decorative icons should not duplicate that name.
- Maintain visible :focus-visible indicators and logical keyboard order; never remove focus indication without a replacement.
- Ensure at least 44 x 44 CSS pixel targets and sufficient separation. Essential actions must be available by touch and keyboard, never hover alone.
- Target WCAG 2.2 AA contrast in both themes; verify actual rendered text, controls and focus indicators. Communicate status with text or symbols as well as colour.
- Associate errors and help text with inputs; expose invalid state and meaningful feedback. Respect reduced-motion preferences.
- Test long text, missing covers, narrow screens, enlarged text and overflow. Loading, empty, error and offline states must be distinguishable.

## 7. Folio domain and privacy boundaries

Ownership and reading status remain independent. Status controls must not infer one from the other. Unknown reading progress remains Untracked; optional unknown metadata stays empty. Keep purchase priorities, reading progress, series wishes and individual-book counts distinct. Preserve one logical record per book and separate series intentions.

Discover-first addition (ADR-020) retains manual fallback and reviewed metadata selection. Start with an empty collection; never bundle personal or seed inventory. Metadata lookup is deliberate and limited to ISBN or title/author, with no private notes, status, ratings or identity sent to providers. No credentials in frontend or Android bundles. V1 offline browsing is read-only; do not imply successful saves or sync when unavailable.

## 8. Tooling decisions

Use custom React components, native TypeScript variant handling and existing CSS Modules. Markdown remains the conventions reference. Storybook is approved as development-only tooling for reusable component stories, documentation, controls, theme and viewport review, and accessibility checks. Co-locate Component.stories.tsx with reusable components; reuse actual global CSS and fonts. Keep stories and Storybook output out of application imports, production assets and Android packaging. Defer automated browser tests, visual regression services and public deployment. Revisit form library choice in C.04.2. Storybook 11.0.5 setup is complete (8/8, owner-verified) under C.01.2; see ADR-021 and the final progress report. Keep typed story factories, Light/Dark/System themes, eight viewport presets and Docs/A11y addons. Central foundations stories live under src/stories/foundations/. Run pnpm build-storybook alongside pnpm quality-check. Automated accessibility analysis supplements manual verification; builds alone do not enforce accessibility tests. Existing testing libraries and other previously approved but unconfirmed dependencies must be checked before use.

## 9. Implementation sequence

| Task   | Scope                                                                    |
| ------ | ------------------------------------------------------------------------ |
| C.01.2 | Storybook setup and compatibility checks; Button, IconButton and stories |
| C.01.3 | Input, Textarea, Select, SearchInput, FormField as required              |
| C.01.4 | Badge, OwnershipBadge, ReadingStatusBadge                                |
| C.05.1 | PageHeader, EmptyState                                                   |
| C.05.2 | BookCover, CoverPlaceholder                                              |
| C.02.1 | BookCard, BookGallery; also contributes to C.01                          |
| C.02.2 | BookList, FilterBar, SortControl                                         |

Then follow the remaining canonical prototype mapping: C.03.1, C.03.2, EXT.01, C.03.3, C.04.1, C.04.2, C.06.1 and D.01–D.03. Loading/error/offline states and D.04–D.06 remain required beyond that mapping.

## 10. Verification and change control

2026-12-17 design reconciliation: ADR-023 accepts practical implementation deviations from static Figma compositions. Use neutral Secondary/badge text, the reconciled Soft palette, regular-weight serif hierarchy, and the shared 10px control radius. Medium buttons and action links use 12px/20px padding and 1.4 line height. Galleries use their own named inline-size container and rem thresholds so enlarged text reduces column count; only Library opts into six wide-screen columns. Keep accessible native controls, optional unknown metadata and session/service availability notices. See ADR-023 and the Figma reconciliation report for the accepted scope and verification limits.

Before each implementation task, consult the latest Global Checklist and inspect the relevant repository files and Figma specification when available. Prefer preserving working behaviour over restructuring. Run the existing quality gate and meaningful component/interaction checks; record actual results and limitations. Design approval does not establish runtime accessibility or feature verification. Update the progress report using canonical task IDs; close a parent task only after its full acceptance criteria are met.

C.01.1 approval is documented here. No application code, tests, repository commits or deployment were performed as part of this documentation task. Storybook setup and its local commit were subsequently confirmed by the owner. Button token/variant reconciliation remains pending under C.01.2.

## 11. Figma design-review updates (2026-12-20)

See ADR-025 for the accessibility supersession of ADR-023 and
`docs/reviews/FIGMA_DESIGN_REVIEW.md` for findings B1–B6, M1–M12, m1–m9 and
P1–P6.

### Semantic tokens and component states

- Colours live in `src/styles/tokens.css` (light) and `src/styles/themes.css`
  (explicit dark and system-dark fallback). Components consume CSS custom
  properties only; no raw hex values in component modules.
- Interaction colours are separate: `--color-focus-ring` for focus-visible
  outlines, `--color-error-text/border/surface` for invalid fields and error
  messages (always paired with an icon and `aria-invalid`), and
  `--color-danger`/`--color-danger-hover` for destructive actions. Error never
  reuses the focus treatment, and destructive never reuses primary.
- Disabled controls use `--color-disabled-surface/text/border` at full opacity
  (no `opacity` hack), keeping labels readable at contrast ≥ 3:1 and disabled
  text at ≥ 4.5:1. Loading state keeps its label and sets `aria-busy`.
- Warning/success surfaces, inverse text, scrim and elevation (`--shadow-sm/md/lg`)
  are shared across both themes. Badges are non-interactive displays; pickers
  use a RadioGroup inside Dialog/BottomSheet with selected state.

### Responsive and breakpoint rules

| Range       | Shell and navigation                                                                                                                | Content and overlays                                                                                                                                                                       |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| < 600 px    | Single-row bottom navigation (5 items, never wraps; scrolls horizontally at 200% text); main inset ≥ nav height + 16 px + safe area | 1-column fields; book gallery 1 col below 16 rem, 2 cols from 16 rem; Dialog `placement="sheet"` anchors to the bottom and includes safe-area inset                                        |
| 600–839 px  | Same bottom navigation strip                                                                                                        | Gallery container thresholds add 3 cols at 32 rem and 4 at 48 rem; sheets become centered dialogs above 40 rem; two-column forms                                                           |
| 840–1199 px | Fixed 80 px compact rail (icon + short label, brand text hidden, selected nav item); bottom navigation hidden                       | 4-column shelves at 48 rem; editors keep sticky bottom save bar above the safe area; Details shows the compact action bar until the 1024 px desktop layout and hides its mobile sticky bar |
| ≥ 1200 px   | Fixed 240 px sidebar with brand text and selected nav item                                                                          | Desktop toolbar fits search, sort, view toggle and Filters in one row; shelf width capped at 76 rem                                                                                        |

At 200% text, gallery columns fall back to fewer columns using rem container
queries, and the bottom navigation remains one non-wrapping strip. IME/keyboard
and Android physical-device checks remain required before shipping.

### Voice and content rules

- Page H1 is a stable destination name (Home, Library, Wishlist, Discover,
  Settings, Add a book, Edit book, Book details). Poetic or contextual lines
  may appear as subheads or supporting copy, not as the H1.
- UI labels are plain action verbs with persistent visible field labels.
  Do not put prototype instructions, preview controls, "sample" labels, or
  provider names in default product copy. Provider names appear only in
  attribution or fallback/unavailable messages.
- Privacy copy describes what is shared in human terms (only the title/author
  or ISBN entered), never notes or library data.
