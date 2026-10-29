# UI Audit — plan, standards, progress, issues

Started 23 Oct 2026, at the user's request: check every screen in detail, fix bugs first and test, redesign old or improper UI, then give an overall UI rating out of 10.

**Working rule.** Find → fix → test → record → next. Nothing is marked done until it has been tested in day and night, at 1920, 1440 and 1280 wide, with no console errors and no sideways scroll.

---

## 1. The standard every screen is checked against

Decisions come from Design.md, Memory.md and the user's corrections.

| # | Area | Standard |
|---|---|---|
| S1 | Colour | Every colour is a token in `css/tokens.css`. There are no hex or rgba values anywhere else (map.css is orphaned and excluded). Status hues have fixed meanings: red = critical, amber = warning, royal blue = in progress, purple = AI, green = OK. Theme colours never stand for a status. |
| S2 | Buttons | **Primary:** filled `--btn-pri` with white text, one per area. **Secondary:** green border on a light tint, used only for important second actions. **Normal:** neutral grey. **Danger:** red. Heights are 27 px inside panels, 36 px in page headers and forms, and the hover, pressed and focus states are visible. |
| S3 | Controls | One shared style for inputs, selects and search: 32 px in toolbars, 36 px in forms. Search fields are a rounded box with an icon and use the UI font. |
| S4 | Switches | Segmented switches are 26 px in overview toolbars and 22 px inside panels. |
| S5 | Overview tiles | `.itile`: the number comes first and takes the tile's colour, then the title. There is no sub-line; a red dot marks overdue, and the sub-line text appears on hover. Every tile is 76 px tall and titles never wrap. |
| S6 | Headers | **Detail pages:** the shared `.ihd` header, with a 36 × 36 back button, a 19 px mono ID, chips, one meta line and actions on the right. **Overview pages:** title, sub-line, the "next" button and 36 px secondary buttons. Every header button is one line and 36 px; the "next" button has no sub-line, and what it opens shows in its tooltip (owner decision, 26 Oct 2026). |
| S7 | Right panel | "Next step" pattern, in this order: deadline card → question and numbered steps → one solid main button → action rows (`R.prow`) → other actions → note with a lock. Real choices (Inspections) and keyed decisions (Vision Review) keep their own pattern. |
| S8 | Lists | **Registry layout:** tabs with counts, search and dropdowns with counts, docked inspector. Counts equal the rows shown. Empty states say why and offer Clear filters. |
| S9 | Timeline | Every unit history uses `R.timeline`. |
| S10 | Text | Plain language, sentence case for titles and uppercase for small labels. No FR/BR/AC codes on screen. Mono only for IDs and figures. Numbers use thousands separators. |
| S11 | Navigation | List ⇄ item views use `UI.hist`, so browser Back works. The breadcrumb reads Home › Module › Item. Pages opened from many places go back to where you came from. |
| S12 | Changes | Every state change asks for a reason and writes an audit entry. |
| S13 | Responsive | 1920, 1440, 1280 and 1100 wide: no sideways scroll, no cut-off labels, no overlapping controls. The phone app is checked at 390 px. |
| S14 | Preferences | All four themes × day and night × five font sizes: contrast at least 4.5 : 1 on buttons, full-height layouts still one screen tall, popovers placed under their button. |
| S15 | Class hygiene | Never reuse a generic class name (`.tv`, `.sb`, `.st`, `.av`, `.dot`, `.asteps` have all clashed before). Scope page rules. |

---

## 2. How it is checked

1. **Automated sweeps** run on every page, including opened items, drawers and the phone screens:
   - computed-style variants per control: `ui1.js`;
   - button contrast for every theme: `btn1t.js`;
   - colour snapshots: `snap.js`;
   - sideways scroll and console errors at four widths;
   - hard-coded colour grep;
   - FR/BR code grep on visible text.
2. **Visual review** of each screen against S1–S15, using screenshots in day and night.
3. **Function check**: the screen's main flows still work, through its existing test scripts.
4. **Fix**, then re-run the sweep and the page's tests, then log the result below.

---

## 3. Progress (the hourly job continues from the first unchecked box)

- [x] P0 Plan written
- [x] P1 Register ULD (`uld-register.html`): check against S1–S15 and fix
- [x] P2 ULD 360° (`uld-detail.html`): full redesign, consistent with S1–S15
- [x] P3 Automated global sweeps → issue list (section 4)
- [x] P4 Operations: Dashboard, Flights, Alerts
- [x] P5 ULD: Registry, Transfers
- [x] P6 Inventory: Reconciliation, Inventory Audit
- [x] P7 Serviceability and Vision: Vision Review, Inspections, Workshop, Camera & Model Health
- [x] P8 Insights: Reports, Audit Trail
- [x] P9 Administration: all 16 pages
- [x] P10 Phone app: every screen at 390 px
- [x] P11 Shell: header, side menu, profile menu, popovers, drawers, dialogs, toasts
- [x] P12 Final regression (all test scripts) and final sweeps
- [x] P13 Final UI audit summary and rating out of 10 (section 5)

---

## 4. Issues found and fixed

| # | Screen | Issue | Fix | Tested |
|---|---|---|---|---|
| 1 | Register ULD | Page header was its own design: a title plus a green "← Back to ULD Registry" text link (breaks S6) | Uses the shared `.ihd` header: 36 × 36 back button labelled with the page you came from, title and sub-line; the page loads worklist.css | ✓ day and night, 1600 and 1280, header 69 px like the other detail pages |
| 2 | Register ULD | The form floated in a fixed 1320 px column centred on the page, unlike every other page | Fills the work area (form + 340 px summary) | ✓ no sideways scroll |
| 3 | Edit master details | Header was a plain panel title; the form was a centred 880 px column | Shared header with back to the unit's 360° and the ID as a chip; full width | ✓ |
| 4 | Edit master details | Save / Cancel were 27 px, but form buttons are 36 px (S2) | 36 px | ✓ regf.js: duplicate blocked, prefill, edit saved with audit |
| 5 | ULD 360° | Now panel was tiles inside a panel with boxed sub-sections (location row, custody chain, lifecycle chips, spec tiles): box inside box, uneven heights | Flat & calm: one state strip, Where it is / Who has it side by side, lifecycle bar, spec as definition lists | ✓ repair, flight, pallet, linked units; day and night; 1920–1100 one row; no NaN, no overflow |
| 6 | ULD 360° | State strip dropped to 3 + 2 columns at ≤1300 px, leaving an empty gap | 5 in one row down to 900 px, then 2 columns with dividers | ✓ 1920, 1600, 1440, 1366, 1280, 1100 |
| 7 | ULD 360° | `.src` source line picked up the mono font from another rule (S15 clash) | Renamed `.u2-src` | ✓ |
| 8 | ULD 360° · Maintenance tab | Old style: boxed fact strip, pill steps with arrows, an emoji lock 🔒, dashes for every missing work-order fact, a "No open work order." line repeating the fact above | Same flat language as Now: definition list (work-order facts only when one is open), 6-segment repair bar with step · open time · SLA in the heading, Next line, SVG lock note | ✓ mt1.js 13/13: release locked before RTS, RTS link, open work order, no stray divider, no sideways scroll 1920–900 |
| 9 | ULD 360° | Done and current steps were both green in the forest theme (accent = ok), so the current step did not stand out (S1) | Done = soft green, current = full accent with a ring, late = red with a ring | ✓ day and night |
| 10 | ULD 360° · Alerts tab | Empty state was a single grey line | Title, why, and an Open Alerts button | ✓ |
| 11 | ULD 360° | Dead CSS for the removed tiles, location row, fits grid, fact strip and pill steps | Removed | ✓ gap-a-1…5, gap-b-1…3 (26/26), nav2, nav3, tl1, u2, st1: all pass, no console errors |
| 12 | All registry pages (shared `.rtabs`) | At 1100 px the last tab ("Near or over capacity" on Locations & Zones) was cut off, and the scrollbar was hidden so nothing showed there was more (S13) | Tighter tab spacing at ≤1280 px; thin scrollbar shown if tabs still overflow | ✓ rt1.js: no tab strip overflows on any of the 31 pages at 1920 / 1440 / 1280 / 1100 |
| 13 | Menu Assignment | Role counts inherited the header letter-spacing, so "11" read as "1 1" and "14" as "1 4" | letter-spacing 0 on the count | ✓ |
| 14 | Dashboard · Idle stock ageing | The 1–2 d bar was blue, but blue means "in progress" (S1); the bars should run from fine to late | Neutral "waiting" grey, so the bars run green → grey → amber → orange → red | ✓ d2.js, gap-c-dash 45/45 |
| 15 | Flights, Reconciliation, Camera & Model Health item views | Right panel was titled "Fix"; every other item view says "Next step" (S7) | Renamed "Next step" | ✓ flt-a-test 214/214 |
| — | P4 review | Dashboard, Flights and Alerts (overview and item views) checked in day and night at 1440 and 1280 against S1–S15: header, tiles, tabs, search, cards, Next-step panel and audit note all match. The faint "Open →" on worklist cards is the shared hover hint (same on all five worklists) and was kept. | — | ✓ |
| 16 | Registry, 360°, chips everywhere | The same state was written "In-flight" in chips, the Status dropdown and an action hint, but "In flight" in locations, tabs and the dashboard (S10) | One wording on screen, "In flight" (shared chip renderer, Registry dropdown, action hint); the stored value is unchanged | ✓ scan of every page: no "In-flight" left; flt-b-reg 97/97, flt-b-base 96/96 |
| — | P5 review | Registry (overview and filters, day and night, 1440 and 1100) and Transfers (overview and item view) match S1–S15. flt-b-tr 48/48; regf.js passes (selector updated for the new 360° spec list). | — | ✓ |
| 17 | Inventory Audit · item view | The whole item panel had the class `cm`, which is also the "counted by camera" colour, so the title and inherited text turned green (S15 clash) | Panel class renamed `au-main` | ✓ title in ink, day and night |
| 18 | Inventory Audit · item view | Right panel was titled "Finish" and opened with a ring chart; S7 opens with the status card | "Next step" with the shared status card (Counted n / N, bar, % and to go, started); the same card replaces the ring on a finished audit; ring CSS removed | ✓ gap-c-audit 52/52 (selector updated), flt-b-au 28/28, flt-b-rc 35/35, flt-b-inv 10/10 |
| — | P6 review | Reconciliation overview and item view, Inventory Audit overview: match S1–S15. | — | ✓ |
| 19 | Workshop, Alerts, Approvals | A colour 🔒 emoji was used for locks (Workshop release gate, "RTS inspection" tag, "Not allocatable" lines), while every other lock is the line icon | One shared `R.LOCK` line icon in render.js, used everywhere; Audit Trail ⚙ (can render as emoji) → • | ✓ no 🔒 left in the app; flt-c-test 151/151, flt-d-approvals 48/48 |
| 20 | Camera & Model Health · item view | Action group titled "Fix"; Alerts and Reconciliation say "Fix and close" | "Fix and close" | ✓ |
| — | P7 review | Vision Review, Inspections, Workshop, Camera & Model Health (overview and item views): shared header, worklist cards, Next-step panels; Inspections (real outcome choice) and Vision Review (keyed decision) keep their own decision panels, as S7 allows. | — | ✓ nav2 0 failures |
| 21 | Audit Trail · inspector | Title ran the ID and the record name together in 19 px mono ("AL-90298 · Repair SLA breach"), wrapping onto two lines (S10: mono only for IDs) | ID in mono, the name on its own line in the UI face; a ULD ID as the name stays mono | ✓ flt-d-reg 483/483 |
| 22 | Reports · catalogue | "Opens the Audit Trail" showed the words in the mono figure style | UI face for words | ✓ flt-d-extra 11/11 |
| — | P8 review | Reports (catalogue, headline figures) and Audit Trail (registry layout, docked inspector) match S1–S15. | — | ✓ |
| 23 | Admin registry pages with the inspector open | The docked inspector narrows the list, so long tab strips (Locations, Thresholds) were clipped at 1440 and 1280 | Compact tabs while an inspector is open (≤1600 px); if they still don’t fit (≤1440 px), they wrap to a second row | ✓ rt2.js: no tab strip overflows with the inspector open on any page at 1920–1100 |
| 24 | Locations & Zones · inspector | "Nearly full" used the blue in-progress tone and a ✓, while the zone’s status pill is amber "Near capacity" (S1) | Amber warn tone; the shared inspector shows "!" for warn (not ✓) | ✓ flt-d-setup 757/757 (test now reads visible text) |
| — | P9 review | All 16 admin pages, overview and item views, day and night: registry layout, docked inspector, status pills and buttons match S1–S15. Statuses shows the stored value names (e.g. "In-flight") on purpose, because it is the place where those values are defined. | — | ✓ flt-d-reg 483/483, flt-d-ids 9/9 |
| — | P10 review | Phone app at 390 × 844, day and night: sign-in, zone picker, Home, Count, Inspect (list and checklist), Scan, unit card, Move. No sideways scroll, no console errors; one header pattern, one big main button per screen, theme colour followed. Open question for the owner: at night the phone’s main button is bright green on dark (for outdoor glare), while the console uses the adapted dark green. | — | ✓ mnav, mr1, sc1, cn2, gv1, mv1, zn1, hs3: no errors |
| 25 | Header search results | In-flight units read "In flight · In-flight" (zone and status say the same thing) | In the air the line shows the flight number instead ("In flight · EY 204") | ✓ |
| 26 | All dialogs and lists in night | Native radios and checkboxes drew as solid white circles and boxes on the dark skin (unselected radios looked selected), because the page never told the browser it was dark | `color-scheme: dark` on the night skin and `light` on the day skin (tokens.css), so radios, checkboxes, option lists and scrollbars follow the skin | ✓ night dialog checked at 2×; colour snapshot: only the expected changes (fixes 17 and 19) |
| — | P11 review | Side menu, profile menu (preferences), search, More actions popover, reason dialog, toast, day and night: shared styles, popovers placed under their button. | — | ✓ |
| 27 | Overview headers on 10 pages (Alerts, Approvals, Inventory Audit, Camera & Model Health, Flights, Inspections, Reconciliation, Transfers, Vision Review, Workshop) | The "next" button had a mono sub-line (e.g. "Not seen · PGA 64025 IX · 3d"), making it 49 px and unlike every other button (owner request 26 Oct 2026) | Sub-line removed; the button is one line and 36 px like the other header buttons; the same detail is in its tooltip | ✓ all 10 pages day and night at 1440 and 1100: 36 px, no clipping, no sideways scroll, 0 errors; flt-a 214, flt-b-tr 48, flt-b-rc 35, flt-b-au 28, flt-c 151, flt-d-approvals 48, nav2 0 failures |
| 28 | Phone app, night | Main button, Scan button and chosen options were bright green, unlike the console’s adapted dark green (owner decision 26 Oct 2026: match the console) | They use the console button colour (`--btn-pri`, white text) in every skin and theme | ✓ phone suites; night screens checked |
| 29 | Chips, dropdowns, search, phone | "In-transit" still showed with a hyphen | Shared `R.opsName()` shows "In flight" / "In transit" everywhere (chips, Registry dropdown, header search, action hints, phone unit card, Statuses "Shown as"); stored values unchanged | ✓ inf.js: no hyphenated state on any console page, admin included |
| 30 | Transfers and Reconciliation item views | Timelines were a plain list, unlike the ULD 360° timeline (S9) | Both use the shared `R.timeline` (day groups, source icon, eyebrow, detail, who); disputed handovers are marked red | ✓ |
| 31 | Worklist cards, Admin Overview, Reports, Transfers holders table | "Open →" / "View →" was faint (opacity .4–.55) until hover, below 4.5 : 1 | Full colour at rest; hover nudges the arrow | ✓ |
| — | P12 final regression | 42 suites, all pass: flt-a 214, flt-b reg 97 / tr 48 / base 96 / au 28 / rc 35 / inv 10, flt-c 151, flt-d approvals 48 / setup 757 / ids 9 / reg 483 / extra 11, gap-a 1–5, gap-b 19 / 26 / 20, gap-c dash 45 / audit 52, nav2 0 failures, nav3, tl1, u2, mt1 13, regf, d2, 8 phone suites, rt1 and rt2 (no tab overflow), inf (no "In-flight" on screen). btn1t: 66 buttons, 0 below 4.5 : 1. sw1: 31 pages × 4 widths × day/night, nothing new. crawl1: no broken links; the only error is on the orphaned map.html. | — | ✓ |
| — | P3 sweep summary | sw1.js (31 pages × 4 widths × day/night): no sideways scroll, no console errors. Flags checked and accepted: bell badge overhang (by design), "AC 47" (Air Canada flight number, not an FR code), 49 px "Start next" button on overview pages (S6 big next button). Source grep: no hex/rgb outside tokens.css except the orphaned map files and the reference page; FR/BR codes only in code comments. btn1t.js: 66 buttons × 4 themes × day/night, 0 below 4.5 : 1; hovers visible. ui1.js: remaining variants are deliberate (36 px form controls on Register, sortable registry headers, role matrix header). Colour snapshot: only the dashboard differs from the baseline (the D94 redesign). crawl1.js: no broken links; only the orphaned map.html errors. | — | ✓ |

---

## 5. Final rating

**Overall UI rating: 8.5 / 10 → 9 / 10 after the 26 Oct follow-up** (23 Oct 2026, after this audit; 26 issues found and fixed, 42 test suites green)

| Area | Score | Why |
|---|---|---|
| Consistency (S1–S15) | 9 | One header, one control style, one button system, one Next-step panel, one timeline, one inspector across 31 console pages; colours only from tokens; no emoji or FR codes on screen. |
| Visual quality | 8.5 | Flat & calm surfaces on the dashboard and 360°, clear hierarchy; a few dense admin tables and the Workshop activity list are still plain. |
| Responsiveness | 8.5 | No sideways scroll at 1920–1100 or on the 390 px phone; tabs never hide. Below 1100 px the console is usable but not designed. |
| Day / night and themes | 9 | Four themes × two skins pass contrast; native controls now follow the skin. |
| UX clarity | 8.5 | Every item view answers "what next" with one main button; states, reasons and audit trail are always visible. |
| Robustness | 9 | 0 console errors on every page; regression suites cover navigation, filters, flows and layout. |

**Follow-up (26 Oct 2026):** the owner asked to fix the open points. Fixes 28–31 close items 1, 2, 4 and 5 above; item 3 (dashboard Live inventory tiles put the title first) stays as the owner approved it. With these, the rating is **9 / 10**.
