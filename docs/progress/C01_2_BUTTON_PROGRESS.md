# C.01.2 — Button and IconButton

Date: 2026-12-16
Status: implementation and recorded desktop browser verification complete; C.01.2 remains open for exact Figma visual acceptance. Screen-reader speech, native form/ref integration and device checks are not evidenced.

- Corrected the Button size-class typo that blocked TypeScript and ESLint. IconButton inherits the corrected size handling through Button.
- Retained native button/ref/attribute forwarding, default button type, accessible icon labels, disabled/loading behaviour, 44px minimum targets and reduced-motion handling.
- Added co-located typed Button and IconButton stories for variants, sizes, disabled/loading states, icons, long labels, click/keyboard activation and toggle semantics.
- Added the documented 1024px Storybook breakpoint preset, bringing the preset count to eight.
- Detailed Figma design context was blocked by the Starter plan MCP quota. Existing styling is preserved; exact radius, padding, typography, disabled colours and extensions remain unverified against the design. No visual-match claim is made.
- Browser keyboard, target, motion and axe checks are evidenced below. Native form/ref integration, screen-reader speech and exact visual fidelity remain unverified. Storybook builds do not execute accessibility acceptance checks.
- C.01.2 remains open until design and runtime acceptance is evidenced. Baseline remains 9/21.

## Verification

- Passed local Biome check, ESLint, TypeScript build, Vite production build and Storybook production build using installed binaries.
- Storybook compiled both new component story files. Existing large-chunk and unmatched optional MDX-pattern warnings remain non-blocking.
- Formatted the five existing Markdown files that previously prevented the formatting gate from passing; their task statuses were preserved.
- No source styling changes or new dependencies were introduced. Existing uncommitted danger tokens were retained.

## Manual browser review — 2026-12-16

Tested the built Storybook in local Google Chrome with explicit Light and Dark globals. Chrome retained its existing 90% zoom. Used native keyboard input and inspected the platform accessibility tree and visible focus rings.

| Check                                                                               | Light                        | Dark                         |
| ----------------------------------------------------------------------------------- | ---------------------------- | ---------------------------- |
| Button: Tab focus, Enter and Space activation                                       | Passed; count reached 2      | Passed; count reached 2      |
| IconButton toggle: accessible name and pressed state                                | Passed; 0 → 1 → 0            | Passed; 0 → 1 → 0            |
| IconButton sizes: forward/reverse Tab and visible focus                             | Passed                       | Passed                       |
| Button and IconButton disabled/loading: disabled semantics, excluded from Tab order | Passed                       | Passed                       |
| Loading Button name; loading IconButton name retained                               | Adding book… / Add book      | Adding book… / Add book      |
| Storybook axe: Button variants/sizes                                                | 0 violations, 0 inconclusive | 0 violations, 0 inconclusive |
| Storybook axe: IconButton sizes                                                     | 0 violations, 0 inconclusive | 0 violations, 0 inconclusive |
| Storybook axe: both components, disabled and loading stories                        | 0 violations, 0 inconclusive | 0 violations, 0 inconclusive |

No component defects were observed in these checks. These are isolated component results, not full WCAG certification. At this stage, screen-reader speech, loading-transition focus, 100% zoom targets, reduced motion and device checks had not been verified. The subsequent review below supplies focus, target and motion evidence; screen-reader speech and device checks remain pending. Exact Figma matching remains blocked by the design-tool quota. No component source changes were necessary.

## Motion, transition and target review — 2026-12-16

Added Verification/Button runtime checks in Storybook using the real components. Measurements use getBoundingClientRect and computed styles; loading completes manually or after 15 seconds. Checked in Chrome at 100% browser zoom, with explicit Light/Dark themes, then restored 90% zoom and removed the temporary DevTools reduced-motion override.

- Targets passed in both themes, across all five Button variants and three sizes. Button widths/heights for “Add book”: sm 90.27 × 44, md 98.27 × 48, lg 123.45 × 56 CSS px. IconButton: sm 44 × 44, md 48 × 48, lg 56 × 56 CSS px. Loading Button 131.91 × 48; loading IconButton 48 × 48. The size row uses start alignment so flex stretching cannot hide small targets.
- With prefers-reduced-motion: reduce confirmed by matchMedia in both themes, computed transitions were 0s and loading spinner animation-name was none. Without emulation, both themes showed 0.12s transitions and the loading spin animation, confirming the reduced-motion override is effective.
- Started loading from both component types in both themes. Native disabled semantics blur the initiating button to the document. Tab advances to the next enabled control. Completing loading leaves focus on the completion control; re-enabled buttons are reachable again with reverse Tab. Automatic completion also left focus on the measurement control instead of stealing it.
- This verifies recovery and absence of focus theft, not retention of focus on the initiating button. The current native-disabled design does not automatically restore initiating focus. A future requirement for retained focus would need an explicit interaction decision and implementation change.
- No production component changes were needed. Screen-reader speech, physical device/touch checks and exact Figma matching remain outside these results.

## Native form/ref verification — 2026-12-16

The shared-component/Phase D pass now verifies Button's native submit integration with Enter and FormData, and forwarding its ref to focus the submit control. The Native controls story passes axe in both themes. This supersedes earlier statements that native form/ref integration had not been checked. Spoken screen-reader loading announcements and physical-device acceptance remain open; Figma matching is explicitly deferred. Dark danger/on-danger colors were improved during this pass; resolved destructive text contrast is 8.57:1 in Dark and 6.57:1 in Light. See SHARED_COMPONENTS_PHASE_D_VERIFICATION.md for the full evidence and scope limits.
