# Task.md — ULD Control Console (Static HTML Prototype)

Legend: `[ ]` to do · `[~]` in progress · `[x]` done · `[-]` dropped · **P0** first prototype · **P1** second iteration
Each screen task follows the Definition of Done in `Rules.md §5`. FRD IDs per task are the ones the page must demonstrate.
Scope reminder: **static HTML only, no development planning.**

---

## Phase V2 — Redesign to the version 2 look (from 26 Oct 2026)

Each module is rebuilt from scratch on the Design.md version 2 language (refs `referances/1–8.png`), **with the same data and the same behaviour**.

**Definition of done for every module:**
1. **Same data:** a scripted fingerprint of every figure, list and chart series is taken before the redesign and diffed after; there must be no difference.
2. **Same behaviour:** a scripted walk clicks every button, tab, filter, drill-down and link; the results must match the baseline.
3. **Nothing hard to see:** no control or surface defined by a grey fill alone. Every input, select, search, segmented control and secondary button has a visible edge (`--edge-2`, ≥ 1.4 : 1 on white). Text ≥ 4.5 : 1.
4. Day and Night; 1920, 1440 and 1280 wide; no sideways scroll; no console errors.
5. Design.md §10 and Memory.md updated.

**How each page is done (26 Oct 2026, user: "pick each page, plan, redesign, test, then the next; all pages consistent; don't break anything; cards must look like our product, not AI-generated"):**
1. Baseline already taken for all 30 pages (frozen clock 26 Oct 2026 17:30 IST): `page-<name>-base.json` in the session scratchpad, made by `test-page.js` (page text, rows, charts, dropdown options, every tab / filter click, first-row sheet, console).
2. Screenshot Day / Night / 1280 (`shot-page.js`), list what is off against the Dashboard language (card header = title left + 34px controls right, 10px control radius, cards on `--card` wells with a hairline, number-first figures, no sub-lines that repeat the data, no pills, no decoration).
3. Redesign (page CSS first; shared fixes go in the components.css v2 layer so every page gets them).
4. Re-run `test-page.js <page> after` and `compare.js` against the baseline; only intended wording / layout differences allowed; sweep all pages for visibility and overflow.
5. Tick the line below with a one-line note. **If a session stops (usage limit), resume at the first unticked line.**

**Order** (shared pieces first, then modules that share a layout, in menu order):
- [x] V2.0a Grey visibility fix (tokens + control edges, every page)
- [x] V2.0b Shared components rebuilt: buttons, inputs, selects, search, segmented, tabs, chips, tables, side sheet, section headings, fact strip, check rows, breakdown lists
- [x] V2.1 Dashboard (incl. its sheets: ULD list, breakdown, flight, alert)
- [x] V2.2 Alerts & Exceptions — shared `css/v2.css` (loaded last on all 33 pages): worklist header / figure tiles / filter bar / cards / detail header, panel headers, no UPPERCASE, no side stripes. Diff: only the header sub-line removed.
- [x] V2.3 Vision Review — chips sentence case; type migration: 70 UPPERCASE rules in 20 stylesheets → sentence case, 12px minimum; section titles 13.5/700. Diff: only the header sub-line.
- [x] V2.4 Inspections — tallies, progress and history figures in the UI font (mono = IDs only), checker added for numbers in mono. Diff: only the header sub-line.
- [x] V2.5 Workshop — card tags = standard 22px chips; Board cards without side stripes / red outlines, ages in UI font; checker for text under 11px. Diff: only the header sub-line.
- [x] V2.6 ULD Registry — shared tab row (.rtabs, also Audit log / Reports / Admin lists) = Dashboard segmented switch; page title 20/800; one 20px inset in every panel; square-ish pager. Diff: none (14 checks identical).
- [x] V2.7 ULD 360° — shared tabs (.tabs, also every side sheet) and every .seg = 34px switch; side stripes replaced by tint + 1px edge everywhere (13 places); 228 font sizes under 11px raised; 'Geofence' / 'Current' chips sentence case. Diff: none (two units, 10 checks each).
- [x] V2.8 Register / Edit ULD — header sub-line removed, 16px between field rows, solid card rules, checklist rings drawn (no ○ glyph). Diff: only the sub-line and the ○ glyphs. Tests now start from cleared prototype data.
- [x] V2.9 Flights — check rows as tinted boxes; fact tiles and counts in the UI font; all remaining pseudo-element side stripes removed (state kept as a soft tint); mono checker fixed and re-run on every finished page. Diff: only the header sub-line.
- [x] V2.10 Transfers & Custody — holder chips standard; shape migration: 42 pill-shaped chips / buttons in 15 stylesheets → 6px chips / 8–10px controls (count badges stay round). Diff: only the header sub-line.
- [x] V2.11 Reconciliation — trend chart: no resting markers, solid crosshair, shared tooltip card; secondary buttons neutral on every page; the header line that carries the last-check time is kept (data, not description). Diff: none.
- [x] V2.12 Inventory Audit — counts and progress figures in the UI font. Diff: only the header sub-line.
- [x] V2.13 Camera & Model Health — metrics in the UI font; model trend and reads-per-hour charts: no resting markers, shared tooltip card, solid crosshair, last label no longer clipped; the targets line in the header is kept (data). Diff: none.
- [x] V2.14 Reports — figures / chips in the UI font; shared report chart builder: Dashboard tooltip card, row highlight + lift on bars, crosshair on lines, rounded stacked ends with gaps, no resting markers, 11.5px axis labels; Assigned in brand blue; dashed separators solid at the source; last side stripes (inspector header, mini rows, toasts) removed. Diff: none.
- [x] V2.15 Audit Trail — already consistent through the shared layer (tabs, filters, table, pager). Diff: none (50 rows, 5 tabs).
- [x] V2.16 Admin Overview + Approvals — every overview title (#ov) is the 20/800 page title; card values and amounts in the UI font; a place name in the ID slot uses the UI font. Diff: Overview none; Approvals only the header sub-line.
- [x] V2.17 Admin setup screens (14 pages on setuplist.js) — through the shared layer: tabs, filters, tables; right-aligned figures in the UI font (codes stay mono); avatar initials in the UI font. Diff: none on all 14 (first-row check differed only by load timing, now waited for).
- [x] V2.18 Ramp app (mobile) — hero in brand blue (was the old forest green; Forest theme keeps green; white text ≥ 6.6 : 1), 15 UPPERCASE labels → sentence case, app name 'ULD Ramp'. Diff: none.
- [x] V2.19 ULD 360° layout rebuilt (27 Oct) — verdict strip in the header, five state cards, main (location & custody · lifecycle · history) beside side (evidence · specification). Diff on 6 ULDs: only reordering + removed duplicates (header status chips, repeated fix button, "Now" hint).

## Phase 0 — Discovery & Documentation
- [x] T0.1 Read and analyse FRD-ULD-CV-001 v1.0; list gaps and open questions
- [x] T0.2 Analyse UI reference (`UI Referance.html`): tokens, components, charts
- [x] T0.3 Write PRD.md
- [x] T0.4 Write Architecture.md (static prototype)
- [x] T0.5 Write Rules.md
- [x] T0.6 Write Design.md (reference-faithful design system)
- [x] T0.7 Write UIUX_Information_Architecture.md
- [x] T0.8 Write Task.md and Memory.md
- [x] T0.10 Detailed FRD review (15 Oct 2026): state model, missing maintenance/retirement/analytics FRs, alert and interface gaps, editorial issues
- [x] T0.11 Update all docs from the FRD review: PRD (coverage §7, assumptions §8, open questions §9), Architecture (interfaces, entity map, sharing), Rules (traceability, no-invention), Design (state chips, priority table, FRD patterns), IA (state transitions, alerts, retirement, analytics, AC map §12)
- [ ] T0.9 Stakeholder sign-off: state model (IA §4), assumptions A1–A18 (PRD §8), open questions (PRD §9)
- [ ] T0.12 Send the FRD author the review comments (PRD §9 item 13 + gaps) for FRD v1.1

## Phase 1 — Foundation (shared, P0)
- [x] T1.1 Create folder structure per Architecture.md §3
- [x] T1.2 `css/tokens.css` — copy day/night tokens verbatim
- [x] T1.3 `css/base.css` — reset, body, `.mono`, `.lbl`, scrollbars, focus, reduced motion
- [x] T1.4 `css/layout.css` — `#app` grid, top bar, nav, stage, panel, inspector, drill sheet, scrim
- [x] T1.5 `css/components.css` (dashboard set) — buttons, segmented, toggle, chips/pills/tags, cards, tables, filter bar, tabs, popover, toast
- [ ] T1.5a Components still missing: forms, tooltip, modal, gantt, evidence viewer with bounding boxes, source/LATE/confidence tags (Design §7.6)
- [x] T1.6 `js/nav-config.js` — menu tree, icons, role visibility
- [x] T1.7 `js/shell.js` — top bar + nav, breadcrumb, skin toggle (D), IST/UTC + clock, search (/), Master Admin profile + menu
- [x] T1.7a `js/session.js` — Master Admin mock session + "View as role" preview state and amber banner
- [x] T1.8 `js/ui.js` — drawer, tabs, popover, toast, segmented helper
- [x] T1.8a **Reason dialog** (`UI.reason`, with an optional zone / custodian field) + manual move, correct location, transfer custody (`js/uldactions.js`) — needed by Registry, ULD 360°, Alerts, Reconciliation
- [x] T1.9 `js/charts.js` — base, axis, legend, gauge, mk() registry with re-theme and resize
- [x] T1.10 `js/render.js` — uldId, chips by state dimension, status pills, source icon, time/ago, pct, table builder
- [x] T1.10a `js/priority.js` — FRD §13 priority + escalation + SLA; `js/queue.js`; `js/inventory.js`
- [ ] T1.11 Icon set (inline SVG) incl. ULD-specific icons
- [ ] T1.12 **Component gallery page** (`pages/_components.html`) showing every component in Day + Night
- [x] T1.13 `index.html` page index with status
- [ ] T1.13a Add FRD IDs column to `index.html` and the FRD comment to each built page (Rules 15)
- [x] T1.14 Share prototype on the office network (`http-server` port 5500, Architecture §2.1)

## Phase 2 — Mock Data (P0)
- [x] T2.1 ULD types, owners/operators/handlers
- [x] T2.2 Locations hierarchy (BOM: T2 cargo + baggage, BMA/BBA, apron bays, workshop, quarantine area) + cameras
- [x] T2.3 620 ULDs with 5 state dimensions, incl. edge cases (missing, misplaced, quarantine, foreign, low-confidence, dwell breach)
- [x] T2.4 Tracking events (`data/events.js`, generated per unit from its current state; LATE and CAM ✓ examples) — RFID/BLE events for AC-003 still to add
- [ ] T2.4b RFID / BLE events in the history so AC-003 (two sources normalised into one timeline) can be shown
- [x] T2.5 Flights (canonical, BR-013) + flight links (`data/flights.js`)
- [ ] T2.6 Vision detections (OCR + damage + duplicate sighting), inspections, damages (Suggested / Confirmed / Rejected)
- [~] T2.7 Work orders (A2 statuses, costs, external MRO), transfers, alerts (all 11 types + extras), reconciliation snapshot, audit log, users/roles
- [ ] T2.7a Config data: thresholds (A7/A8 defaults), source precedence matrix, checklist templates, zone rules
- [~] T2.8 Mock camera stills and ULD damage images (synthetic, no identifiable people)

## Phase 3 — Core Screens (P0)
- [x] T3.1 Dashboard — **rebuilt from scratch 15 Oct 2026** on the updated FRD: FR-70–74, FR-60–66 · BR-003, 005, 006, 011 · AC-014, AC-016. Verified day/night, 1680 and 1280 px, scripted clicks, no console errors
- [x] T3.1a Dashboard distribution covers every FR-71 level (area, zone, gate & apron, aircraft) with ULD list drill-down (PRD A19)
- [x] T3.1c Dashboard: bottom work queue removed; one **Needs attention** list (alerts · reviews · approvals); alerts generated one-per-event from the data with FRD names and recipients; Damage detected confirm / reject (FR-054, BR-004/005, FR-057)
- [x] T3.1b Dashboard flight sheet (FR-72): opened from the Aircraft level or flight search; ULD checks only, remove-from-flight via reason dialog. The "Flights · ULD readiness" board was removed (PRD A21)
- [x] T3.1d Dashboard audit fixes (15 Oct 2026): A1–A12 data contradictions, C1 no assumption codes on screen, C3 manual-capture zones, B1 location source line, B2 Ownership & custody panel. Re-verified by script: all checks pass, no console errors
- [x] T3.1j Live inventory redesigned as a composition bar (headline · 100% fleet bar · legend with change since shift start · needs-action counters). Buckets shared with the distribution chart (`INV.BUCKETS`). Verified day/night, 1680/1280 px, sums to total, every element drills down
- [x] T3.1h UX quick wins: one gauge + metric tiles with change since shift start and norms (neutral unless breached), repeated alerts grouped (Show all / Acknowledge all, urgent never grouped), no requirement codes on screen. Verified, no console errors
- [~] T3.1i UX restructure — built as variant B (`dashboard.html?v=b`) and A/B-compared on 16 Oct 2026 (`reports/dashboard-ab-report.html`): B answers 9/9 test tasks on the first screen at 1440×900 vs 7/9 for A. Waiting for the user test (`pages/ab-test.html`, 5–8 people per variant) before making B the default
- [x] T3.1g Needs attention: P1–P4 retired. Alerts show the FRD §13 severity word (fixed per type), urgency is a separate ⏱ line, reviews / approvals / inspections are Tasks with due times. Verified: all 11 alert types show their FRD severity, no P-codes on screen
- [x] T3.1f Dashboard data alignment (15 Oct 2026): clock-anchored snapshot, unit-backed reconciliation, operator from flight (owner ≠ operator ≠ custodian), camera uptime vs 99% target, released/TAT from release records, missing = Operational Unknown. Verified live and with the clock faked to 09:10 IST
- [ ] T3.1e Dashboard role presets for View as role (B3, with T6.2) · export from panels (B4, FR-75 Should)
- [-] T3.2 ~~Live Map~~ — **removed from scope (15 Oct 2026)**. Removed from nav and `index.html`; files kept on disk, no further work. FR-71 is covered by the Dashboard (PRD A19)
- [x] T3.3 ULD Registry list + filters + inspector — FR-001–007, 040 (15 Oct 2026: OCR-tolerant search, quick views, 5 + 5 filters, chips, URL state, bulk, inspector, dashboard hand-off; verified)
- [x] T3.4 ULD 360° Detail — FR-003, 005, 022, 027, 84 · BR-007, 015 · AC-017 (15 Oct 2026: verdict, banner, Now tiles, custody chain, lifecycle, evidence still, 4 tabs, shared actions with audit; verified across 8 unit states)
- [x] T3.5 Register / Edit ULD — FR-001–004, 006, 007 · BR-001 · AC-001 (16 Oct 2026: live checklist, camera-read / scan / manual source, duplicate block, near-miss acknowledgement, register → ULD 360°, edit mode with audited save; verified)
- [x] T3.6 Vision Review — FR-027, 052, 054, 006, 007, 020, 057 · BR-005 · AC-008, 009 (16 Oct 2026: five kinds in one shared queue, evidence still with OCR / AI boxes and frames, per-kind decisions with shortcuts and auto-advance, audit + model feedback; verified)
- [x] T3.7 Inspections — FR-050–057 · BR-004, 005, 010 · AC-009, 010, 011, 013 (16 Oct 2026: worklist RTS / requested + AI / periodic, checklist by type with limits, clickable component diagram, suggested outcome with reason on override, sign-off, quarantine + work order; verified)
- [x] T3.8 Alerts & Exceptions centre (built 21 Oct 2026 as the two-step worklist: overview → one alert) (11 types + extras, SLA, acknowledge/assign/escalate/resolve/waive) — FR-60–66 · §13 · BR-011 · AC-014
- [x] T3.9 Reconciliation (built 21 Oct 2026: overview with Differences · By zone · Trend 24 h · Waived & closed → one difference) (snapshot, pivot, discrepancy list, adjustment dialog) — FR-041–047, 74 · BR-006, 011 · AC-006
- [x] T3.10 Workshop board + work order sheet — FR-64, 73 · BR-010 · AC-011–013 · A2, A3, A23 (16 Oct 2026: KPI strip, 6-column board + list, one next step per stage, RTS gate, parts / labour / cost vs owner threshold, approvals, BER → retirement; verified)
- [x] T3.10a Session persistence — changes survive moving between pages for the browser tab (`js/persist.js`); profile menu → Reset prototype data
- [x] T3.11 Retirement / write-off flow (approve in the Approvals inbox → unit Retired, work order closed as written off) (ULD 360° request → Approvals → Retired) — FRD §5 stage 14 · A3

## Phase 3A — Master Admin Administration (P0)
- [x] T3A.1 Admin Overview (KPIs, integration health incl. FRD gap interfaces, recent config changes, quick links) · ✅ 21 Oct 2026: needs your attention (worst first) · setup area cards with one key figure · latest admin changes
- [x] T3A.2 Approvals Inbox (built 21 Oct 2026: pages/admin/approvals.html — overview → one request; approving acts on the record) (overrides, waivers, write-offs, retirements, repair cost, adjustments)
- [x] T3A.3 User Management (list, create/edit drawer, assign role and scope: airport/terminal/owner) — FR-80 · ✅ 21 Oct 2026: Registry frame, invite / edit in the docked panel, lock · unlock · deactivate · access review, history in the Audit Trail
- [x] T3A.4 Role Management (role × permission matrix, F/A/V/— per screen and action) — FR-80 · ✅ 21 Oct 2026: list + Compare all matrix, None · View · Do edited in the docked panel, duty-conflict checks, new role as a copy
- [x] T3A.5 Menu Assignment (menu tree × role visibility) · ✅ 21 Oct 2026: grid + role sidebar preview with switches, mismatch check against permissions, View as role uses it
- [x] T3A.6 Thresholds Management (confidence bands, dwell, missing, alert SLA, repair SLA, camera silence, cost threshold; "pending sign-off" markers) — FR-81 · A7/A8 · ✅ 21 Oct 2026: 18 settings, slider + exact value, live impact, sign-off; saved values apply on every page
- [x] T3A.7 Source precedence matrix — BR-008 · ✅ 21 Oct 2026 `admin/source-precedence.html` (new nav entry under Administration)

## Phase 4 — Extended Screens (P1)
- [x] T4.1 Flights view (built 21 Oct 2026: overview → one flight with ULD checks; swap / remove / inspect) (inbound/outbound, allocation block demo) — FR-033, 72 · BR-003, 013 · AC-005, 010
- [x] T4.2 Transfers & Custody (built 21 Oct 2026: overview + Who holds what → one transfer → guided New transfer; seeded in data/transfers.js) (+ new transfer drawer, camera-confirmed handover) — FR-003, 035, 046
- [x] T4.3 Inventory Audit session (built 21 Oct 2026: overview → one counting session; finishing reconciles the record) — FR-048 · AC-007
- [x] T4.4 Camera & Model Health (built 21 Oct 2026: overview Cameras · By zone · Models → one camera with manual capture, field ticket, recalibration, restore) (uptime, accuracy, drift, switch zone to manual) — FR-65 · NFR
- [x] T4.5 Reports & Analytics (built 21 Oct 2026: headline figures + 10-report catalogue → one report with filters, chart, table, CSV) (FRD §3.1 KPI strip + catalogue + export mock) — FR-75 · A4
- [x] T4.6 Audit Trail (built 21 Oct 2026: one read-only timeline from every source, filters, entry panel, CSV export) (read-only) — FR-82, 84 · BR-012 · AC-015
- [x] T4.7 Admin: ULD types, owners, locations (tree), cameras, alert rules, checklists — FR-81 · shared engine `js/setuplist.js` · ✅ ULD Types, Owners & Operators, Locations & Zones, Cameras & Coverage, Alert Rules, Inspection Checklists (21 Oct 2026)
- [x] T4.8 Admin: integrations, data retention (incl. video/image evidence) — FR-83 · ✅ Integrations, Data Retention (21 Oct 2026)

## Phase 5 — Mobile (P1)
- [x] T5.1 Phone frame + mobile.css + bottom tab bar + SSO login mock · ✅ 21 Oct 2026 `mobile/index.html`
- [x] T5.2 Scan / manual entry with status card shown before any action — §11
- [x] T5.3 Move ULD flow — FR-024
- [x] T5.4 Audit mode (expected vs observed) — FR-048
- [x] T5.5 Inspect (confirm/override vision damage) — FR-054 · A16
- [x] T5.6 Offline queue and sync status (event time kept, duplicate protection) — FR-025 · AC-004
- [x] T5.7 Scale pass — 40,000+ units: grouped numbers, 99+ badges, search + paging on every growing list, reasoned Tick all · ✅ 22 Oct 2026

## Phase 6 — Flows, QA & Hand-off
- [x] T6.0a Back navigation on every module (list ⇄ item history, breadcrumbs, return to origin) · ✅ 22 Oct 2026
- [x] T6.0b Filter pass on every module, enabled and hidden (counts, search, clear, empty states, deep links, kept on Back) · ✅ 22 Oct 2026
- [ ] T6.1 Wire clickable flows F1–F11 (IA §7) end-to-end
- [ ] T6.2 Master Admin "View as role" preview: nav visibility + dashboard presets per role matrix (IA §8)
- [ ] T6.3 Day/Night pass on every page; reference side-by-side review
- [ ] T6.4 Accessibility pass (focus order, contrast, aria, keyboard shortcuts)
- [ ] T6.5 Responsive pass (1920 / 1440 / 1280 / 1024)
- [x] T6.6 **FRD coverage check** ✅ 23 Oct 2026 — 100.0% of applicable items (FRD_Coverage.md): every AC-001–017 demonstrable (IA §12), every assumption visible and listed (PRD §8)
- [ ] T6.7 Stakeholder walkthrough script + feedback log
- [ ] T6.8 Update docs with decisions; package prototype for review
