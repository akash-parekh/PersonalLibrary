# Folio — Figma Design Review

|                    |                                                                                 |
| ------------------ | ------------------------------------------------------------------------------- |
| **File**           | `Folio — Design System & Interactive UI`                                        |
| **Figma key**      | `HwGIswDMqq6iAnFTYLnHks`                                                        |
| **Pages reviewed** | `0:1` — _Folio • Foundations, Screens & Flows_ · `0:2` — _Internal Only Canvas_ |
| **File updated**   | 2026-12-10 · access: view-only                                                  |
| **Review date**    | 2026-12-20                                                                      |
| **Status**         | Review complete — **not ready for dev handoff** (6 blockers)                    |
| **Reviewer**       | Design review pass (scene graph + clean screenshots; no local app code)         |

---

## How to use this document

- Findings are numbered by severity: **B**locker, **M**ajor, **m**inor, **P**olish. IDs (e.g. `B3`) are stable — reference them in comments, issues and PRs.
- Every finding lists **Location** (Figma node IDs), **Problem**, **Suggestion**, **Done when** (acceptance criteria), and **Effort / Impact**.
- **Effort:** L = hours · M = 1–3 days · H = cross-team / multi-day.
- **Impact:** H = blocks a core job or handoff · M = degrades usability or increases dev risk · L = polish.
- **Suggested owner** is a lane, not a person: _Design systems_, _Product design_, _Eng partnership_.
- "Done when" is written to be testable against the Figma file, not opinions.

**Recommended reading order:** Executive summary → Findings index → Blockers → Top 3 leverage → Missing states → Appendix.

---

## 1. Executive summary

Folio has unusually strong foundations for a design-stage product: complete dark parity, a clean enabled-state contrast record, a restrained palette, explicit product decisions, and one genuinely production-shaped component (Form field). The **visual language is credible**; the **product surface is not yet a spec**.

The file is broad (244 screen/responsive frames) but shallow where it matters. The core job — _know what I own and where I am in a book, from the library_ — is not represented in the card or row model. The shell (toolbar, nav, active state) is inconsistent or absent across 100 of 112 desktop frames. Mobile is dominated by chrome, and the accessibility references (320 px, 200% text) fail in ways a developer would have to invent around. Roughly 80 flow frames are **prototype scaffolds** — full-page canvases with instruction copy and equal-weight buttons — rather than dialog, sheet and state specs. Finally, the token and component models cannot express states the product requires: Error looks like Focus, Destructive looks like Primary, and Disabled is an opacity hack at ~2.7:1.

**Bottom line:** keep the visual system; rebuild the **card/status model**, the **Library shell**, the **overlay/flow surfaces**, and the **semantic state tokens** before handoff. None of these are cosmetic — each removes a decision a developer would otherwise improvise.

### Scorecard

| Area                             | Verdict                                                           |
| -------------------------------- | ----------------------------------------------------------------- |
| Visual language & palette        | **Strong** — coherent, restrained, dark parity complete           |
| Colour contrast (enabled states) | **Strong** — 4,234/4,234 text/bg pairs ≥ 4.5:1                    |
| Typography                       | **Weak** — 100% Regular, 32% of text ≤ 12 px, no token scale      |
| Components & states              | **Weak** — cannot express combined or disabled/destructive states |
| Library / core JTBD              | **Blocked** — status invisible, no quick-log, chrome-heavy        |
| Mobile & responsive              | **Blocked** — first screen dominated, 200% refs break             |
| Overlays & flows                 | **Blocked** — scaffolds, not specs                                |
| Accessibility rehearsal          | **Partial** — honest attempt, but self-defeating at 200%          |
| Handoff readiness                | **Not ready** — missing system components and state matrix        |

---

## 2. What to keep (do not regress)

1. **Dark parity is complete** — 122 light / 122 dark frames, and dark Home reads coherently.
2. **Enabled-state contrast is clean** — 4,234/4,234 opaque text/background pairs meet 4.5:1; only 4 layers were excluded (translucent disabled states). The file's claim matches measurement.
3. **Restrained palette** — 8 hexes total: `#111715`, `#17211c`, `#1a3829`, `#536259`, `#8fd1ae`, `#afbdb4`, `#edf4ef`, `#ffffff`.
4. **Target sizes on primary controls** — 48 px buttons and filter chips; 60–76 px nav cells.
5. **Decision log is explicit** (`7:4339`) — ownership/reading independent, unknown progress = Untracked, series wishes excluded from counts, Hardcover first with Google Books fallback, privacy rules (only ISBN or title+author shared), offline read-only, 5 destinations, Android ISBN scanning, reading goal retained. _This is the best artifact in the file; keep it and link it from every flow._
6. **Form field is the strongest component** — 10 variants (Theme × Empty/Filled/Focused/Error/Disabled). Use it as the model for Button, Input and Status.
7. **Honest framing** — "design only, no app implementation" is stated, not implied.
8. **Generous coverage** — 234 app frames + 10 responsive references gives reviewers real surface area.

---

## 3. Findings index

| ID  | Severity | Finding                                                        | Area               | Effort | Impact | Suggested owner                 |
| --- | -------- | -------------------------------------------------------------- | ------------------ | ------ | ------ | ------------------------------- |
| B1  | Blocker  | Status invisible / unloggable on Library                       | UX, components     | M–H    | H      | Product design + Design systems |
| B2  | Blocker  | Mobile Library chrome eats first screen; Android loses filters | Layout             | M      | H      | Product design                  |
| B3  | Blocker  | 320/360 + 200% refs fail; nav covers captions; nav reflows     | Layout, a11y       | M      | H      | Product design                  |
| B4  | Blocker  | ~80 flow frames are prototype scaffolds                        | Handoff, flows     | H      | H      | Product design                  |
| B5  | Blocker  | Error == Focus; Destructive == Primary                         | Tokens, components | M      | H      | Design systems                  |
| B6  | Blocker  | Component models can't express required states                 | Components         | M      | H      | Design systems                  |
| M1  | Major    | Desktop Library toolbar waste + debug line + grid dead strip   | Layout             | M      | H      | Product design                  |
| M2  | Major    | Titles / active nav / shell context inconsistent               | IA, components     | M      | H      | Product design + Design systems |
| M3  | Major    | Empty/Loading/Error are detached takeovers                     | Flows              | M      | M–H    | Product design                  |
| M4  | Major    | Details: status center stage, actions buried, spec copy        | UX                 | M      | H      | Product design                  |
| M5  | Major    | Add Book: 3 layouts, placeholder-only fields, Save under nav   | Forms              | M–H    | H      | Product design                  |
| M6  | Major    | List view is a separate low-density scaffold                   | Components         | M      | H      | Product design                  |
| M7  | Major    | Wishlist logs 1 of 5 cards; Series has no UI                   | UX                 | M      | M      | Product design                  |
| M8  | Major    | Discover leaks provider, lacks async states, placeholder "why" | UX, content        | M      | M      | Product design                  |
| M9  | Major    | Settings mostly info cards, prototype entries, hidden actions  | UX                 | M      | M      | Product design                  |
| M10 | Major    | Reading progress & Goal underspecified                         | Flows              | M      | M–H    | Product design                  |
| M11 | Major    | Responsive = one screen per width; no tablet/landscape rules   | Layout             | M–H    | M–H    | Product design                  |
| M12 | Major    | 33 px pills used as selection controls                         | Components, a11y   | L      | M–H    | Design systems                  |
| m1  | Minor    | No weight hierarchy (all Regular)                              | Typography         | L–M    | M      | Design systems                  |
| m2  | Minor    | 32% of text ≤ 12 px                                            | Typography         | L      | M      | Design systems                  |
| m3  | Minor    | Disabled via opacity drops contrast                            | Tokens, a11y       | L      | M      | Design systems                  |
| m4  | Minor    | Prototype disclaimers / dev notes in UI                        | Content            | L      | M      | Product design                  |
| m5  | Minor    | Edition results show no editions                               | Flows              | M      | M      | Product design                  |
| m6  | Minor    | Home repeats two galleries; goal far below fold                | Layout             | M      | M      | Product design                  |
| m7  | Minor    | Form field component vs instances disagree                     | Components         | L–M    | M      | Design systems                  |
| m8  | Minor    | Layer / token hygiene                                          | Handoff            | L      | L–M    | Design systems + Eng            |
| m9  | Minor    | No icon system                                                 | Components         | M      | M      | Design systems                  |
| P1  | Polish   | Grid math dead strip (48 px)                                   | Layout             | L      | L      | Product design                  |
| P2  | Polish   | Radius outliers; no elevation tokens                           | Tokens             | L      | L      | Design systems                  |
| P3  | Polish   | Sample data inconsistent / uniform                             | Content            | L      | L–M    | Product design                  |
| P4  | Polish   | Voice inconsistency (poetic vs plain)                          | Content            | L      | L      | Product design                  |
| P5  | Polish   | Bottom nav rebuilt 3 ways                                      | Components         | L      | M      | Design systems                  |
| P6  | Polish   | Details missing secondary-content states                       | Components         | L      | L      | Product design                  |

---

## 4. Blockers

### B1 — Status is invisible and unloggable on the Library (core JTBD)

**Location:** Library `2:124`, `3:912`; responsive refs `14:10474`, `14:10547`, `14:10620`, `14:10762`; List view `9:4905`; `Folio / Book card` `8:4331`.

**Problem:** Cards expose only cover, title and author. There is no ownership badge, no reading badge and no quick-log affordance. `Folio / Status` is instanced **24 times total**, never on a card or a row; the only per-row action is `Open book`. The product's core promise — know what you own and where you are — is not visible where users look.

**Suggestion:**

- Split `Folio / Status` into `Ownership badge` (Owned / Want to Buy / Not Owned / Archived) and `Reading badge` (Untracked / Want to Read / Reading / Read / On Hold / DNF).
- Add badge slots to grid cards, list rows, Home shelves, Wishlist and Discover results.
- Add inline quick-log (opens the picker) on cards and rows; keep `Open book` as the primary tap.
- Compose both badges on the same card where both exist.

**Done when:** every book surface in Light and Dark, Desktop and Android, renders both badges for a sample with a combined state (e.g. _Owned + Reading_), and quick-log is reachable in one tap from Library.

**Effort:** M–H · **Impact:** H · **Owner:** Product design + Design systems
**Area:** hierarchy/scannability, UX/interaction, components

---

### B2 — Mobile Library chrome eats the first screen; Android loses filter parity

**Location:** `2:124` (desktop), `3:912` (Android).

**Problem:**

- Android stacks **7 rows of chrome** (Add book, List view, Sort, Filters, search, chips, status line). First cover starts at **y 735**; bottom nav starts at **839** → only **104 px visible**, with ~78% of usable height spent on chrome.
- Android shows **2 chips** (All books, Owned) vs **5 on desktop** — parity is silently lost.
- No result count anywhere.
- Desktop has 5 control rows (y 173–513) plus a status line; first cover at **y 578**.

**Suggestion:**

- One adaptive **two-row toolbar**: row 1 = search + view toggle + Sort + Filters (with active badge); row 2 = horizontally scrollable chips, identical set at every width.
- Result count + removable filter tokens + Clear all.
- Target first cover ≤ 320 px on Android and ≤ 360 px on desktop.
- If space forces it, move ownership/reading filters into the Filters sheet — do not drop chips.

**Done when:** first cover is visible above the fold at Android 412×915 and desktop 1440×900, chip set is identical across platforms, and a result count is present in Empty/Filtered/Loaded states.

**Effort:** M · **Impact:** H · **Owner:** Product design
**Area:** layout/responsiveness, hierarchy

---

### B3 — 320/360 + 200% text references fail; nav covers captions and reflows 3/2

**Location:** `14:10474` (320), `14:10547` (360), `14:10926` (320 • 200%), `14:11440` (200% Dark).

**Problem:**

- At 200%, card title (y 781–871) and author (y 879–947) sit **behind the two-row nav (y 771–915)**.
- At 320/360, second-row captions fall under the nav (320: y 815–857; 360: y 852–899).
- 200% nav splits into uneven rows (107/107/107 then 160/160), 4 px left inset, no selected state, no scroll inset; content runs to y 1511.
- Cover-internal text stays 24 px/10 px — the 200% rehearsal is only partial.
- 320 uses "Your library"; 200% uses "Library".

**Suggestion:**

- Define a scroll region above the nav with bottom inset ≥ nav height + 16 px.
- Single-row 5-item icon+label nav that cannot split (or a scrollable strip / More overflow).
- Center labels, add a Selected state, respect safe-area insets.
- Scale cover text or document the artwork exception explicitly.
- Extend the 200% proof to Details, Add Book and Settings.

**Done when:** at 200% on 320, no text is occluded by nav at rest or at scroll end; nav never wraps to two rows; every destination has a selected state; the 200% set covers Library, Details, Add Book and Settings.

**Effort:** M · **Impact:** H · **Owner:** Product design
**Area:** layout/responsiveness, typography/a11y

---

### B4 — ~80 flow frames are prototype scaffolds, not specs

**Location:** Ownership picker `10:6970`, Reading picker `10:7357`, Archive confirmation `9:5318`, Unsaved changes `13:9516`, Filters `9:4606`, Sort `9:4804`, Import mapping `9:5502` / review `9:5701`, Sign-in failure `13:8748`, Recovery flows / Edge-case review `13:9612`, Ownership•/Reading• state frames `10:7060–10:7932`, plus Android/Dark twins.

**Problem:** These are 1200 px full-page canvases with a headline and a vertical stack of equal-weight buttons. Prototype instructions live in the UI ("Click-through example…", "Choose a scenario to inspect…", "Recovery example • no live authentication…"). There is:

- no dialog/sheet chrome,
- no book context,
- no current selection in pickers,
- no scrim/focus/Back,
- no active nav,
- Archive names no book,
- Import has no mapping table.

**Suggestion:** rebuild as production surfaces:

- **Pickers** → Android/compact bottom sheet; desktop popover/dialog with a book mini-header, Ownership and Reading sections, selected check/radio, independence helper, apply/undo.
- **Archive** → destructive confirmation with cover/title/author, consequence copy, danger action, Cancel, plus a Restored/Undo snackbar spec.
- **Import** → stepper: file chip, column-mapping rows/dropdowns, duplicate comparison table, validation summary, progress, success.
- Move index frames (`Recovery flows`, `Edge-case review`) to `Internal Only Canvas` (`0:2`) or annotations.

**Done when:** each flow exists as a real overlay with chrome, book context, current selection, focus/Back spec, and Light+Dark + Desktop+Android variants; no instruction copy appears in product UI.

**Effort:** H · **Impact:** H · **Owner:** Product design
**Area:** handoff, UX flows

---

### B5 — No semantic colour language: Error == Focus, Destructive == Primary

**Location:** `Folio / Form field` `11:8616` (Focused) vs `11:8620` (Error) + Dark `11:8636`/`11:8640`; Form error `9:5117`; Archive confirmation `9:5318`; palette `1:32`.

**Problem:**

- Focused and Error are identical: same mint fill + same 2 px ring.
- Error helper text is 12 px default ink `#17211C` with no icon.
- The palette has no error/danger/warning/success/focus tokens.
- Archive confirmation uses primary green `#27654B` — the same visual weight as Save.

**Suggestion:** add tokens to **both** collections (`Folio / Light`, `Folio / Dark`): `error/text`, `error/border`, `error/surface`, `danger/default`, `danger/hover`, `warning`, `success`, `focus/ring`.

- Error field = error border + icon + error-coloured message.
- Focus = separate 2 px focus-visible ring with offset.
- Destructive confirmations use the danger style.

**Done when:** Focused and Error are distinguishable in a greyscale screenshot; archive/delete actions are visually distinct from primary save; every token exists in both theme collections.

**Effort:** M · **Impact:** H · **Owner:** Design systems
**Area:** typography/contrast, components

---

### B6 — Component models can't express required states; disabled is an opacity hack

**Location:** Status `8:4330`, Android navigation `8:4334`, Button `8:4329`, Input `8:4332`, Form field `11:8648`.

**Problem:**

- **Status** is a 9-value single enum mixing Ownership (Owned / Want to Buy / Not Owned) and Reading (Untracked / Want to Read / Reading / Read / On Hold / DNF). It cannot render _Owned + Reading_. No Archived value.
- **Android navigation / Sidebar** have only Theme → no Selected, so zero Android or responsive frames show an active tab. Sidebar items are hand-styled per frame.
- **Button** = Style Primary/Secondary/Disabled as peers → _Primary + disabled_ is impossible. No pressed/focus/loading/icon/size/destructive. Disabled = 45% opacity (≈ **2.7:1**).
- **Form field** Disabled = 50% opacity (≈ **3.1:1**).
- **Input** has only Theme — no focus/filled/error/disabled/clear — while Form field has 10 variants.

**Suggestion:**

- Split badges into `Ownership badge` and `Reading badge` with tone/size props; compose in cards.
- Nav gets `Selected=Yes/No` (icon + label + indicator); Sidebar reuses the nav item.
- Button = **Style** (primary/secondary/tertiary/destructive) × **State** (default/hover/pressed/focus/disabled/loading) × **Size** + leading icon, with real disabled tokens.
- Bring Input to Form field parity.
- Make Form field width a prop (320/364/480/full).

**Done when:** a _Primary + disabled_ instance exists at ≥ 3:1; a _Owned + Reading_ card renders from components only (no frame overrides); Android and responsive frames show a selected nav item; Input and Form field share a state matrix.

**Effort:** M · **Impact:** H · **Owner:** Design systems
**Area:** components, handoff

---

## 5. Majors

### M1 — Desktop Library: toolbar waste, debug line, grid dead strip

**Location:** `2:124`, `14:10762`.

**Problem:** Five control rows (y 173–513) plus the sentence `Filters: ownership + reading + genre  Sort: Title A–Z  Grid / List` at y 537 push the grid to y 578 (~44% down; 1440×900 loses row 2). Grid uses 1072 px inside a 1120 px column (header ends at 1412, cards at 1364).

**Suggestion:** two-row toolbar; replace the sentence with `12 books · Title A–Z` + active filter tokens; columns 6×160 + 5×32 = 1120 (or left-align the header to 1072).

**Done when:** first cover ≤ 360 px at 1440×900; header and grid share the same right edge; no debug sentence in UI.

**Effort:** M · **Impact:** H · **Owner:** Product design

---

### M2 — Titles, active nav and shell context are inconsistent

**Location:** 112 desktop frames + responsive `768`/`1024`/`320`/`360` + Android.

**Problem:**

- Only **12 of 112** desktop frames show an active sidebar pill; **100 have none** (Add Book, all state frames).
- 768/1024 highlight **Home** while the page is "Your library".
- Bottom nav never shows an active tab.
- H1s are internal names: "Loading", "Error", "Goal", "Find the right book.", "Review the file columns.", "Ready for your review.", "Keep your changes?", "A few details need attention.", "Archive this book?", "Recovery flows", "Reading status", "Your library, at a glance.".
- Library is titled "Library" on Android/200% and "Your library" on 320/360/768/1024.

**Suggestion:** H1 = destination name; express state in a banner/sheet/empty heading. Active mapping: Details + Add Book → Library; Import/Archive → Settings. Add Selected to nav. Fix responsive refs. Strip debug titles.

**Done when:** every frame has an active destination; H1s are a small stable set; responsive refs highlight the correct destination.

**Effort:** M · **Impact:** H · **Owner:** Product design + Design systems

---

### M3 — Empty/Loading/Error are detached takeovers with duplicate actions and wrong copy

**Location:** `4:826`, `4:1191`, `4:1224` + Android `4:1294`/`4:1494`/`4:1512` + Dark.

**Problem:** No active nav or toolbar context. Loading has both `Return Home` and `Home`; Error has `Try again` + `Back to Home` + `Home`, with sync copy ("Your changes haven't synced.") for a load failure and no cause/assurance. Loading is an H1 "Loading" + 3 bars, not a chrome/card skeleton. Empty does not distinguish first-run, filtered-empty and all-archived.

**Suggestion:** keep the Library shell + active nav; skeleton toolbar + 6 skeleton cards or 3 rows; max one primary + one secondary; error copy = cause + reassurance ("your saved books are safe") + Try again + offline/manual; separate empty variants.

**Done when:** each state keeps nav + toolbar context; no duplicate home actions; three distinct empty variants exist.

**Effort:** M · **Impact:** M–H · **Owner:** Product design

---

### M4 — Details: status centre stage, actions buried, spec copy, Archive as a peer

**Location:** `3:540`, `3:983`; Archive `9:5223`; Archive confirm `9:5318`.

**Problem:** Ownership pill `Want to Buy` + `Mark as Owned`; reading "Reading status • independent of ownership" + `Read` pill; sentence "Progress, dates, rating, edition and ISBN: not provided"; notes are plain "Add a note…"; Edit book / Archive book / Change ownership / Change reading are all equal secondary and stacked. On Android, Mark as Owned is at y 756–804 and Edit/Archive/Change at 1187–1439 (below fold).

**Suggestion:** a "Your status" module with two labelled rows (Ownership, Reading), each with badge + contextual `Change`/toggle; reading row expands a progress summary + contextual primary `Update progress` when Reading; Archive moves to a `…` overflow + danger dialog; replace spec copy with real rows (`Add pages`, `Add rating`, `Add ISBN`); editable notes; Android sticky bottom bar.

**Done when:** status is legible without reading a sentence; Archive is not a peer of Edit; Android primary actions are reachable without scrolling.

**Effort:** M · **Impact:** H · **Owner:** Product design

---

### M5 — Add Book: three divergent layouts, placeholder-only fields, unlabeled chips, Save under nav

**Location:** `3:760`, `3:1131`; Form filled `9:5012`; Form error `9:5117`; Android `9:7902`/`9:7963`; Form field `11:8648`.

**Problem:** Base screen uses placeholders only (Title\*, Author(s)\*, ISBN optional); `Not Owned`/`Untracked` pills are unlabeled; optional fields are a sentence ("Optional: cover, genre, series, edition, pages, dates, rating and private notes.") with no controls; buttons are Find edition / Save book / Fill sample fields / Preview validation error with no Cancel. Android Save book is at 833–881 (42 of 48 px under the nav at 839). Form filled/error are a different 4-field 480/364 px form with "Design sample" under every helper and a footnote ("ISBN, edition, pages, dates and rating: not provided. Notes are private."). Form field is built at 320 px but instanced at 480/364.

**Suggestion:** one spec — persistent labels + required markers, helper/error slots without filler, labeled status pickers via the two-badge model, collapsible "More details" with all optional fields, primary Save book + secondary Find edition/Cancel, sticky footer above Android nav/IME, delete divergent variants, Form field width prop.

**Done when:** exactly one Add Book layout per platform/theme; every visible field has a persistent label; Save is fully visible above the nav and keyboard; no "Design sample" copy.

**Effort:** M–H · **Impact:** H · **Owner:** Product design

---

### M6 — List view is a separate low-density scaffold

**Location:** `9:4905`, `9:7839`.

**Problem:** New page "Your library, at a glance." with no active nav, search, filters, toolbar or count. Rows are ~210 px tall with 24 px Playfair titles and plain "Not Owned · Untracked" + `Open book`; no thumbnail, badges, quick-log or overflow. Three rows fit. Bottom actions are `Switch to cover grid` + `Cancel / back to library`.

**Suggestion:** make List a toggle inside the Library shell; 56–72 px rows (88 px with a 40×60 thumbnail), Inter title/author, both badges, inline quick-log, `…`; keep toolbar/tokens/count; specify load-more/virtualisation.

**Done when:** toggling view preserves filters, sort and scroll; a row shows both badges and quick-log; density is ≥ 8 rows at 900 px height.

**Effort:** M · **Impact:** H · **Owner:** Product design

---

### M7 — Wishlist logs 1 of 5 cards; Series section has no UI

**Location:** `3:677`, `3:1082`.

**Problem:** Only card 1 has the mint strip ("The Quiet Forest • Want to Buy • Read") + `Mark as Owned`; cards 2–5 are bare. No count or grouping. "Series collection intentions" is a heading + paragraph only.

**Suggestion:** apply the same card pattern to all items (badges + quick actions/overflow), add a count ("4 books · 1 series wish"), and either build real series-wish rows (series, author, owned/read counts, Add series CTA, empty state) or remove the section until built.

**Done when:** every Wishlist card shows status; series wishes are represented by real rows or absent.

**Effort:** M · **Impact:** M · **Owner:** Product design

---

### M8 — Discover leaks the provider, lacks async states, uses placeholder "why"

**Location:** `3:592`, `3:1031`; fallback `4:972`; Lookup unavailable `13:9324`; No results `13:9420`.

**Problem:** A field plus a separate `Search Hardcover` button puts the vendor in the CTA. Copy reads "Only title + author or ISBN is shared. Google Books is offered if Hardcover is unavailable." A dev control `Preview: Lookup unavailable` sits in UI. Every card says "Why this book? A genre you enjoy • Sample explanation". No loading, empty-query, zero-results or inline-unavailable designs.

**Suggestion:** one search field with an inline icon button + Enter, generic `Search` label; human privacy copy ("We share only title+author or ISBN… never notes"); provider names only in fallback ("Hardcover didn't respond — search Google Books instead"); remove Preview controls; design loading skeleton, no-results with manual fallback, inline unavailable banner + Google Books secondary; real rule-grounded explanations + info popover.

**Done when:** no provider name appears in the default state; loading/zero-result/unavailable are designed; explanations are specific per card.

**Effort:** M · **Impact:** M · **Owner:** Product design

---

### M9 — Settings is mostly info cards without controls; prototype entries; Android actions hidden

**Location:** `3:801`, `3:1172`.

**Problem:** Cards Appearance, Private account, Book metadata, Your data, Offline. Only Appearance has `Switch theme`, while its copy says "Light / Dark • follow system" (no selected state, no System option). Your data promises JSON backup/restore, CSV export and reviewed import but only offers `Import library`. No sign out/email/delete/archived books on desktop. `Sign-in prototype` and `Review edge cases` appear in UI. On Android, Import is at 877–925 under the nav and Archived at 945+ below the fold.

**Suggestion:** every card is a control or a chevron; Appearance = segmented Light/Dark/System with selected state; Your data = list (Export JSON backup, Export CSV, Import library, Archived books); Account section (email, Sign out, Delete account + confirm); rewrite as rows; move prototype entries to the internal canvas; add scroll inset on Android.

**Done when:** no card is informational-only; Appearance has a visible selected option; Account and Archived books exist; no prototype entries in UI.

**Effort:** M · **Impact:** M · **Owner:** Product design

---

### M10 — Reading progress and Goal are underspecified

**Location:** `4:859`, `4:894`; Android `4:1312`/`4:1332`; Home goal panel `2:47` y 1375–1535.

**Problem:** Progress is a single `Current page (optional)` with no total pages, percentage, bar, validation or saved state. `Save progress` and `Mark as Read` are equals, plus a `Home` helper. Copy: "Total pages unknown. Leave progress untracked if you prefer. Finishing is an explicit action." Goal is a bare `Books to finish this year` field (no current value/year/stepper) + Save goal + Home. Home shows only the unset state (`Action/Goal` 95×48); no in-progress, achieved, edit, remove or rollover.

**Suggestion:** dialogs/sheets from Home — progress = current page, optional total, live % + bar, unknown-total helper, validation, primary Save progress, secondary Mark as Read with confirm, success toast/undo; Goal = year label, prefilled value + stepper, save/cancel; Home panel states: unset / "3 of 12 · 25%" + bar / achieved / edit-remove.

**Done when:** progress shows a computed percentage when total is known and validates > total/negative/non-numeric; goal has set/in-progress/achieved/edit states on Home.

**Effort:** M · **Impact:** M–H · **Owner:** Product design

---

### M11 — Responsive is one simplified screen per width; no tablet/landscape rules

**Location:** `14:10474`/`10547`/`10620`/`10762`/`10926` + Dark; Sidebar `8:4333`.

**Problem:** Each breakpoint contains only a Library-like page with Add book + Filters — no search/sort/list/badges/Details/Add Book/Settings/dialogs/states. 768 keeps a 240 px sidebar (31%) plus a 192×320 illustration at y 499–819. Sidebar is fixed 240×1320 with no rail/compact/shorter variant. No Android 600/840 dp, foldable or landscape; no Android 200%. Desktop canvases are static 1320/1680 with no viewport behaviour (sticky sidebar/toolbar/footer unspecified).

**Suggestion:** define breakpoint rules — compact < 600 (bottom nav, 2-col ≥ 360, 1-col below); 600–839 (rail or bottom nav); 840–1199 (collapsible 72–88 px rail, 4-col); ≥ 1200 (240 sidebar, 6-col, hide illustration below ~1200 height). Cover Library/Details/Add Book/Settings/Import at 360/600/840/1280 + landscape + Android 200%. Define sidebar heights/behaviour and max content width.

**Done when:** a written breakpoint table exists and is demonstrated on at least Library + one form + one dialog per range; tablet and landscape are represented; sidebar has a compact variant.

**Effort:** M–H · **Impact:** M–H · **Owner:** Product design

---

### M12 — 33 px status pills used as selection controls violate the file's own 44×44 claim

**Location:** Add Book `3:760`/`3:1131`, `Separate status controls` `3:790` (89×33, 83×33); Details `3:540` / Purchased `4:1072` badges 93×33, 53×33, 65×33.

**Problem:** No larger hit wrapper exists in the layer tree; labels are 12 px; the same component serves as a passive badge and an interactive control.

**Suggestion:** create a dedicated selectable pill (44–48 px hit area, selected check + fill/outline change); keep 33 px pills display-only; update the checklist claim.

**Done when:** every interactive pill has a ≥ 44×44 hit area in the layer tree; badges are non-interactive.

**Effort:** L · **Impact:** M–H · **Owner:** Design systems

---

## 6. Minors

| ID     | Finding                                                                                                                                                                                                                                                                                | Suggestion                                                                                                                                                                                                                                                   | Effort / Impact |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| **m1** | No weight hierarchy: 4,238/4,238 text layers are Regular (Inter 3,172 / Playfair 1,066); only 6 local styles.                                                                                                                                                                          | Add Inter Medium/SemiBold for buttons, labels, active nav, badges, field labels and headers; Playfair Bold/SemiBold for display. Codify 8–10 named text styles and apply.                                                                                    | L–M / M         |
| **m2** | 32% of text ≤ 12 px: 262 @10, 710 @11, 394 @12 (Android nav labels 11 px, tagline 10 px, cover "DESIGN SAMPLE" 10 px, fine print 11 px, helper/error 12 px).                                                                                                                           | Type ramp: ≥ 12 px functional helper/error (13 px ideal), 13–14 body, 12 sp min nav labels (or 12–13 + icon); 10–11 px only for non-essential artwork/eyebrows.                                                                                              | L / M           |
| **m3** | Disabled via opacity: Button 45% (≈2.7:1), Form field 50% (≈3.1:1); 4 layers excluded from audit; Empty/Filled/Disabled share a fill.                                                                                                                                                  | 100% opacity + disabled surface/text/border tokens (≥ 3:1, ≥ 4.5:1 where values must be read); extend the audit to translucent states.                                                                                                                       | L / M           |
| **m4** | Prototype disclaimers in UI: "Design samples • not your personal collection" (11 px under H1 on 122 frames, y 134 desktop / 182 Android); scanner note "Prototype simulation • no camera or lookup is active"; "Recovery example • no live authentication…"; "Click-through example…". | Move to cover/Start here + internal canvas; replace with real context (counts, sync status) or omit.                                                                                                                                                         | L / M           |
| **m5** | Edition results shows no editions (`4:927`, `4:1350`): copy asks to confirm title/author/language/format/ISBN but shows only a generic book card; `Provider unavailable` is styled as a button; `Continue manually` + `Home`.                                                          | Result rows/cards with cover thumb, title, author, format, language, publisher/year, ISBN, `Use this edition` primary + `Keep my entry`; field-mapping match state; 0/1/many + partial; provider-unavailable as a banner with retry/fallback.                | M / M           |
| **m6** | Home repeats two identical galleries; goal at y 1375–1535 (`2:47`).                                                                                                                                                                                                                    | One primary shelf above the fold (Continue reading + Up next with badges + Update progress); secondary shelves 1 row + "See all"; goal as a compact progress card in Continue reading/top strip (unset / 3 of 12 · 25% / achieved); all visible at 1440×900. | M / M           |
| **m7** | Form field component vs instances disagree: component 320 px, helper/value same ink `#17211C`, placeholder = value colour/size (14 px), Focused/Error strokes not modelled while Form error `9:5117` shows a green outline.                                                            | Width variants/fill container; real state matrix (placeholder secondary ink, helper secondary, error error-token, separate focus ring, disabled tokens); screens instance the component unchanged with no overrides.                                         | L–M / M         |
| **m8** | Layer/token hygiene: every `Action/*` text layer named "Add book"; book card instances named `Open/Details`; fills 7,248 bound vs 4,286 raw; text 3,910 bound vs 328 raw (cover art `#1a3829` hardcoded across themes); radii 7 px outlier ×8.                                         | Role-based layer names (`Label`, `Book card`, `Cover artwork`); documented cover-ink constant; remove 7 px; publish a token map (colour/spacing/radius/type/elevation).                                                                                      | L / L–M         |
| **m9** | No icon system: only `Brand/Bookshelf`; nav is text-only; no sort/filter/list/search/close/overflow/check/error/calendar/camera/info icons; wide buttons ("Switch to cover grid" 163×48, "Cancel / back to library" 194×48).                                                           | 20/24 px stroke icon set (home, library, discover, wishlist, settings, search, filter, sort, grid, list, close, chevron, plus, overflow, check, calendar, camera, info, error); icon+label in bottom nav and compact toolbars.                               | M / M           |

---

## 7. Polish

| ID     | Finding                                                                                                                                                                                                                                       | Suggestion                                                                                                       | Effort / Impact |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------- |
| **P1** | Grid math dead strip: 6×152 + 5×32 = 1072 inside a 1120 column → 48 px strip.                                                                                                                                                                 | Run 6×160 + 5×32 = 1120 or align the header to 1072.                                                             | L / L           |
| **P2** | Radius outliers (7 px ×8 among 8/10/18) and no elevation tokens; panels are flat.                                                                                                                                                             | Add 3 radius tokens + 2–3 elevation levels (dialog, sheet, snackbar/popover) for Light and Dark.                 | L / L           |
| **P3** | Sample data inconsistent/uniform: covers show 6 titles but every caption reads "The Quiet Forest / Sample Author".                                                                                                                            | Matching captions + long-title (2–3 lines), long/multiple authors, non-Latin title, long series, missing author. | L / L–M         |
| **P4** | Voice inconsistency: poetic H1s ("A new chapter starts here.", "Make room for reading.", "Find the right book.", "Ready for your review.", "A few details need attention.", "Your library, at a glance.", "Keep your changes?") vs plain nav. | Keep poetic lines as subheads only; stable destination H1; document the voice rule.                              | L / L           |
| **P5** | Bottom nav rebuilt 3 ways: `Folio / Android navigation` `8:4334` (412×76, 79×60 cells, 11 px); responsive `Bottom navigation` `14:10531` (64×76 @320, 72×76 @360); 200% `Navigation row` `14:11521`/`14:11543` (107×72 & 160×72, 22 px).      | Consolidate into one component with size/scale variants + Selected.                                              | L / M           |
| **P6** | Details missing secondary-content states: missing metadata as a sentence, notes placeholder text, no cover fallback on Details (only standalone No cover `4:1257`).                                                                           | Per-row "Add" or hide empties; reuse the fallback cover; notes empty/editing/saved states.                       | L / L           |

---

## 8. Top 3 highest-leverage changes

### 1. Make status visible/loggable everywhere and rebuild the Library shell around books

Split Status into Ownership badge + Reading badge; add badge slots and inline quick-log to Book card grid/list and Home/Wishlist/Discover items; replace stacked chrome with one adaptive two-row toolbar (search, view toggle, sort, filters, scrollable chips, result count) at 320/360/768/1024/1440; use the same shell for Empty/Loading/Error/List.
**Fixes:** B1, B2, B3 (layout), M1, M3, M6 · **Effort:** M–H · **Impact:** H

### 2. Convert the ~80 prototype scaffolds into real production surfaces, and complete the state matrix

Pickers become sheets/popovers with current selection + book context; Archive becomes a destructive dialog + Undo snackbar; Import becomes a stepper (mapping rows, duplicate comparison, result summary); Auth/Recovery become real inline/banner states; remove `Preview:` / `Recovery flows` / `Edge-case review` from product UI; add long-text, empty, loading, error and combined-status (Owned + Reading) frames.
**Fixes:** B4, M3–M10, m5 · **Effort:** H · **Impact:** H

### 3. Rebuild foundations: semantic tokens, honest component states, responsive/200% rules

Add error/danger/warning/success/focus tokens (Error ≠ Focus, destructive ≠ primary); real disabled tokens (not opacity); Button Style × State × Size + icon, Input full states, Nav Selected, Form field widths/states without overrides; Inter Medium/SemiBold with a 12 px/12 sp minimum; breakpoint rules including Android tablet/landscape; fix bottom-nav reflow + content inset at 320/360/200%.
**Fixes:** B3, B5, B6, M2, M11, M12, m1–m3 · **Effort:** M · **Impact:** H

> **Sequencing:** 3 (tokens/components) unblocks 1 (shell/cards); 1 and 2 can run in parallel once badges, nav Selected and legend tokens exist. Do not build flow surfaces on the current Status model — B6 will invalidate them.

---

## 9. Missing screens/states required before dev handoff

### A. Real overlays and flows

- Ownership picker sheet/dialog: book header, current selection, 3 values + Archived explanation, apply/instant, focus trap/Esc/scrim/Android Back.
- Reading picker sheet/dialog: current selection, 6 values, ownership unchanged, Mark as Read, focus/back.
- Archive flow: Details overflow entry, destructive confirm naming the book (cover/title/author), Archived list in Settings, Restore confirm + Undo.
- Unsaved-changes dialog (Save draft / Discard / Keep editing) and a real Save-conflict state.

### B. Library and shell states

- Empty first-run; Filtered empty (+ Clear filters); All archived.
- Loading: shell + skeleton toolbar + card/list skeletons.
- Error: shell + inline retry + offline/manual.
- Offline read-only banner in Library.
- List view integrated (toolbar/filters/sort/count/long titles/quick-log/overflow/load-more-pagination).
- Search: focused, typing/loading, zero results, clear, recent (if retained).

### C. Forms, lookup, progress, goal

- One canonical Add Book: base/filled/focused/error/disabled/Android keyboard-open + sticky Save; "More details" expanded/collapsed; ISBN validation error + duplicate warning.
- Edition results with metadata (format, language, publisher/year, ISBN, cover), 0/1/many, Use this edition vs manual.
- Reading progress: unknown vs known total, %, validation > total/negative/non-numeric, saved/error, Mark as Read confirm.
- Goal: unset, current value, Home in-progress summary, achieved, edit/remove, year rollover.

### D. Auth and account

- Production Sign in & Verify code: submitting/loading, invalid-code inline error, resend cooldown, expired-code recovery, rate-limit/locked.
- Account screen: email, Sign out, Delete account + confirm.
- Session-expired behaviour.

### E. Import

- Real file-picker step (no file, chosen file, unsupported/oversized/invalid).
- Column-mapping UI with dropdowns + status-mapping rows.
- Duplicates/merge comparison rows; unresolved-status resolution.
- Review summary with counts; importing progress; success summary with counts; partial failure/rollback; cancel/back.
- Desktop + Android, Light + Dark.

### F. Content edge cases

- Long title (3+ lines) and long/multiple authors on card/list/Details/Home/Discover.
- Non-Latin scripts; missing author; long series; very long notes with scroll; many books; missing cover on every surface.
- Known/unknown progress; ownership × reading combinations (Owned+Reading, Not Owned+Read, Owned+Untracked, …).
- 0 pages / 0 goal / negative inputs.

### G. Platform and accessibility

- True 200% text refs for Library, Details, Add Book and Settings (not a partial Library), with fixed nav reflow/safe-area insets.
- Android tablet/foldable/landscape (600/840 dp); Android Back spec.
- IME/keyboard-open states for Add Book, Goal, Progress.
- Reduced motion; network-loss/offline transitions; auth/offline cache clearing (the file itself marks this unverified).

### H. Missing system components

Dialog · Bottom sheet · Snackbar/Toast (with Undo) · Banner/Alert (info/error/offline) · Dropdown/Select · Segmented control · Stepper · Checkbox/Radio/Switch · Overflow menu · Tooltip/popover · Empty-state block · Skeleton loaders (card/row/toolbar) · Badge pair (Ownership + Reading) · Icon set · Nav item with Selected · Button full matrix · Input full matrix · Form field widths.

---

## 10. Handoff gate

Do not start implementation of a surface until it satisfies all five:

1. **Shell:** correct destination title + active nav item + stable toolbar.
2. **State coverage:** empty, loading, error and populated states exist for that surface.
3. **Content stress:** long title/author, missing cover and combined status render without clipping or overlap.
4. **Component purity:** the screen is built from components with no ad-hoc overrides (no hand-styled nav pills, no opacity hacks).
5. **Platform proof:** Light + Dark, and the target width(s) including the 200% reference where applicable.

---

## 11. Appendix — measurements used

### File inventory

- 244 screen/responsive frames: 56 Desktop/Light, 56 Desktop/Dark, 61 Android/Light, 61 Android/Dark, 5 Responsive/Light (320, 360, 768, 1024, 320 • 200% text), 5 Dark.
- 7 variant sets, 6 local styles, 3 variable collections (`Folio / Light`, `Folio / Dark`, `Folio / Dimensions`).
- Foundations `1:32`; Start here `7:4339`; Design checks `14:11492`; Internal canvas `0:2` (31 nodes).

### Variant sets

| Component                  | Node      | Variants                                         | Size       |
| -------------------------- | --------- | ------------------------------------------------ | ---------- |
| Folio / Button             | `8:4329`  | 6 (Theme × Primary/Secondary/Disabled)           | 104×48     |
| Folio / Status             | `8:4330`  | 18 (Theme × 9 statuses)                          | 33 px high |
| Folio / Book card          | `8:4331`  | 14 (Theme × Cover Fallback/0–5)                  | 152×310    |
| Folio / Input              | `8:4332`  | 2 (Theme)                                        | 320×52     |
| Folio / Sidebar            | `8:4333`  | 2 (Theme)                                        | 240×1320   |
| Folio / Android navigation | `8:4334`  | 2 (Theme)                                        | 412×76     |
| Folio / Form field         | `11:8648` | 10 (Theme × Empty/Filled/Focused/Error/Disabled) | 320×94–98  |

### Audit data

- **Text:** 4,238 layers; 4,234 auditable opaque text/bg pairs → **0 below 4.5:1**; 4 skipped (layer opacity).
- **Fonts:** Inter/Regular 3,172; Playfair Display/Regular 1,066; **0 Medium/SemiBold/Bold**.
- **Sizes:** 10 px ×262; 11 ×710; 12 ×394 (32% ≤ 12 px); 14 ×1,602; 16 ×200; 18 ×116; 20 ×88; 22 ×10; 24 ×206; 28 ×324; 32 ×124; 40 ×74; plus non-integer scaled sizes 8.9–22.7 in responsive refs.
- **Colours:** 8 hexes only (`#111715`, `#17211c`, `#1a3829`, `#536259`, `#8fd1ae`, `#afbdb4`, `#edf4ef`, `#ffffff`).
- **Binding:** fills 7,248 variable-bound / 4,286 raw; text 3,910 bound / 328 raw (raw = cover artwork `#1a3829` + overrides). Radii: 10 px ×1,400; 8 ×186; 18 ×24; 7 ×8.
- **Component usage:** `Folio / Status` 24 instances; `Folio / Book card` 64; `Folio / Form field` 40 (Sign in, Verify code, Form filled, Form error — 1–4 each per platform/theme; instanced at 480 desktop / 364 Android); `Folio / Input` 28; Bottom navigation 122; Sidebar nav items 116 each.
- **Active sidebar:** 12 of 112 desktop frames (Home `2:47`, Library `2:124`, Details `3:540` [Library active], Discover `3:592`, Wishlist `3:677`, Settings `3:801` + Dark). 100 desktop frames have none.

### Key geometry

| Item                       | Measurement                                                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop base frame         | 1440×1320 (Home 1440×1680)                                                                                                                                                                              |
| Android base frame         | 412×915 (bottom nav y 839–915)                                                                                                                                                                          |
| Sidebar                    | 240 wide; `Main` x 252 width 1200; page padding 40 → content x 292–1412 (1120)                                                                                                                          |
| Desktop Library `2:124`    | search 173–225; chips 249–297; List 321–369; Sort 393–441; Filters 465–513; status line y 537; card 1 **578–888**; row 2 922–1232; 6 cols x 292/476/660/844/1028/1212 (152 wide, 32 gap = 1072 of 1120) |
| Android Library `3:912`    | Add book 217; List 285; Sort 353; Filters 421; search 489; chips 561; status line 681; card 1 **735–1045**; nav starts 839 → 104 px visible                                                             |
| Desktop Home `2:47`        | Continue reading 277–547; gallery 629–949; gallery 1031–1351; goal 1375–1535                                                                                                                            |
| 320 `14:10474`             | 2 cols, 136 px cards; row-2 captions 815–842 / 842–857 under nav 839–915; nav 5×64×76, 11 px labels, no active state                                                                                    |
| 360 `14:10547`             | 2 cols, 152 px; row-2 captions 852–874 / 882–899 under nav 839–915                                                                                                                                      |
| 768 `14:10620`             | sidebar 240×1024 (31%); illustration 192×320 at 499–819; **Home highlighted on "Your library"**; 3 cols 144 px; captions 15.2/11.4 px                                                                   |
| 1024 `14:10762`            | sidebar 240×1024; Home highlighted; 4 cols 152 px at x 264–944                                                                                                                                          |
| 200% `14:10926`/`14:11440` | title 40/28/32/24 px; single col 288 px; card 1 545–895; title 781–871; author 879–947 **behind nav 771–915**; nav row1 3×107×72, row2 2×160×72, 4 px inset, 22 px labels                               |
| Disabled contrast          | Button 45% on Secondary `#E7EEE9`/`#17211C` over `#F5F7F6` ≈ **2.7:1**; Form field 50% ≈ **3.1:1**                                                                                                      |

### Android controls below the fold / under nav (Light)

| Surface      | Controls                                                                                           | y                                                       |
| ------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Add Book     | `Action/Saved`                                                                                     | 833–881 (42/48 px under nav 839–915)                    |
| Add Book     | `Go/Fill sample fields` · `Preview validation error`                                               | 938–986 · 1006–1054                                     |
| Settings     | `Action/Import` · `Go/Archived books` · `Sign-in prototype` · `Review edge cases`                  | 877–925 · 945–993 · 1013–1061 · 1081–1129               |
| Details      | `Action/Purchased` · `Action/Add Book` · `Go/Archive book` · `Change ownership` · `Change reading` | 756–804 · 1187–1235 · 1255–1303 · 1323–1371 · 1391–1439 |
| ISBN scanner | `Preview: Scan failed` · `Preview: Invalid ISBN`                                                   | 838–886 · 906–954                                       |
| Form filled  | `Preview: Save conflict` · `Preview: Unsaved changes`                                              | 848–896 · 916–964                                       |

### Control sizing notes

- All action buttons are 48 px high (widths 69–228); `Action/Goal` 95×48 exists on Home (not a tap-target failure).
- Status chips in `Separate status controls` (`3:790`) are 89×33 and 83×33 with no larger hit wrapper; Details/Purchased badges 93×33, 53×33, 65×33.
- `Folio / Android navigation`: five 79×60 items, identical fill, 11 px labels, no icons, no selected state.
- `Folio / Book card`: cover frame 152×228 + title 16 px Playfair + author 12 px Inter; no badge or action layers.
- Button Disabled cannot express Primary+disabled; no pressed/focus/loading/icon/size/destructive.
- Sample data: covers show "A Map of Stars", "The Long Way Home", "Paper & Light", "The Still Sea", "Wild Chapters", while every caption reads "The Quiet Forest / Sample Author".

---

## 12. Method and limitations

- **Method:** public Figma file read via scene graph and clean screenshots, cross-checked against raw node properties and computed geometry. Contrast computed from actual fills and layer opacity. No local application code was used.
- **Scope limits:** view-only access, so overrides were inspected but not edited. Prototype interactions and component property definitions were inferred from the layer tree and rendered output, not from the Figma properties panel.
- **Not verified:** reduced-motion behaviour, real network/offline transitions, auth and cache-clearing behaviour (the file itself marks these unverified).
- **Numbers:** counts and coordinates reflect the file at 2026-12-10; re-measure if the file changes.

---

## 13. Change log

| Date       | Change                                                                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------- |
| 2026-12-20 | Initial review compiled into handoff document (findings, acceptance criteria, missing-state matrix, appendix). |
