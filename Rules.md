# Rules.md — ULD Control Console (Static HTML Prototype)

These rules apply to everyone (human or AI) producing files in `basic_html/`.
When a rule conflicts with `Design.md`, **Design.md wins for visuals**, this file wins for code.

---

## 1. Dev Rules

1. **Static only.** HTML + CSS + vanilla JS. No framework, no bundler, no npm, no backend, no `fetch()` of local files. Every page must open by double-clicking (`file://`).
2. **No map view.** The Live Map was removed from scope (15 Oct 2026). Don't add map, plan, GIS or 3D views; show location as a text path, charts and lists (PRD A19).
3. **Reference fidelity first.** Before styling anything, check `Design.md` and `UI Referance.html`. Reuse the reference class names (`.cbtn`, `.zbtn`, `.qc`, `.ms`, `.tbl`, `.sb`, `.chip`, `.alertcard`, `.drill`, `.tab`, `.sv-card` …).
4. **No hard-coded colours, radii or shadows** in page CSS or inline styles. Use tokens (`var(--…)`). A new value must be added to `tokens.css` and logged in `Design.md §10`.
5. **Both skins must work.** Test every page in Day (default) and Night before marking done.
6. **One page = one HTML + optional one page CSS + one page JS.** Shared things go into `components.css` / `ui.js` / `render.js` — never copy-paste between pages.
7. **Mock data lives in `data/*.js` only.** No data literals inside page JS beyond small UI config. Mock data must be realistic (real IATA ULD types, airline codes, plausible flight numbers, Indian airport context e.g. BOM/DEL, IST time).
8. **Simulated actions** (confirm, override, acknowledge, adjust, approve) mutate in-memory data, re-render, and show a toast. Destructive/override actions always open a **reason dialog** first.
9. **Update `Memory.md`** at the end of every work session (status, completed, in progress). Update `Task.md` checkboxes as tasks finish.
10. **No secrets, no real personal data.** Use fictional names; camera stills must be stock/synthetic.
11. **Design as Master Admin.** Every page is built for the Master Admin first: all menus visible, all actions available, cross-airport/owner scope filters present. Role-restricted versions are only *previews* (View as role) and must never be separate pages.
12. **Admin power is still audited.** Even Master Admin actions open the reason dialog for overrides/adjustments, produce audit events, and can't edit audit records (BR-006, BR-012).
13. **Don't break other pages.** After changing shared CSS/JS, open Dashboard and every other built page to check.
14. **Prototype, not development.** Docs and pages describe the UI only. No API design, database schema, sprint plan, estimate or production tech choice goes into `basic_html/`.
15. **FRD traceability.** Every page starts with a comment listing the FRD IDs it covers (`<!-- FRD: FR-050–057 · BR-004 · AC-009 -->`), and `index.html` shows them. Use the short form from PRD (FR-001 = FR-ULD-001, FR-70 = FR-ULD-70).
16. **No requirement codes on screen.** FR-, BR-, AC-, "FRD §" and "PRD A#" references never appear in user-facing text, tooltips or toasts. They belong in page comments, `index.html` and the docs.
17. **Don't invent past the FRD.** When the FRD is silent or contradictory, follow the assumption in `PRD.md §8`. A new assumption must be added there (and to Memory open questions) before it appears on a screen.
18. **One severity engine.** Never hard-code an alert severity, urgency or due time in a page; get them from `js/priority.js` (`PRI.evaluate`, `PRI.compare`, `PRI.task`). Severity is the FRD §13 level for the alert type and is never raised by a rule.

## 2. General Principles

| Principle | Rule |
|---|---|
| **Domain truth over decoration** | Each screen must answer a user question from the IA. If an element doesn't serve a job-to-be-done, remove it. |
| **Separated state dimensions** (FRD §8, BR-002, BR-015) | Never show a single combined "status". Always show Serviceability, Operational, Maintenance, Location and Custody/Ownership as distinct fields/chips (IA §4). |
| **AI is a suggestion** (BR-005, FR-054) | Vision output is purple (`--gap`) + "Suggested" label + confidence % + evidence until a human confirms. AI damage never auto-confirms, whatever the confidence. |
| **Source on every event** (BR-008) | Timeline rows, table rows and tooltips show the event source (CAM / RFID / BLE / UWB / GPS / MOB / MAN / MSG). |
| **Late events stay visible** (BR-007) | Show source time and received time; a delayed event gets a "Late" tag, never disappears. |
| **No silent edits** (BR-006) | Edits produce an appended audit event; UI shows old → new value and the reason. |
| **Serviceability gate** (BR-003) | Unserviceable/Quarantine ULDs render disabled (lock icon) in any allocation picker; forcing it raises a P1 alert. |
| **Close with a disposition** (BR-011) | Alerts and discrepancies close only with a disposition, or are waived by an authorised role with a reason. |
| **Evidence privacy** (PRD A15) | Mock camera stills never show identifiable people; real stills would blur them. |
| **Consistency** | Same thing, same component, same place, same words, on every page. |
| **Progressive disclosure** | List → Inspector (side) → Drill-down sheet → Full page. Don't open a full page when an inspector will do. |
| **Keyboard friendly** | `/` focus search, `D` skin, `Esc` close drawer/modal, `[`/`]` paging, arrows in lists. |
| **Accessibility** | WCAG 2.1 AA contrast (tokens already comply), `:focus-visible`, `aria-pressed` on toggles, `aria-selected` on tabs, `role="dialog"` + `aria-modal` on drawers, never colour alone. |

## 3. Technology & Coding Standards

### 3.1 HTML
- `<!doctype html>`, `lang="en"`, `<html data-view="day">`, UTF-8, viewport meta.
- Semantic tags: `header`, `nav`, `main`, `section`, `aside`, `table`, `button` (never clickable `div`).
- Buttons: `type="button"`; toggles use `aria-pressed`; tabs use `role="tablist"/"tab"` + `aria-selected`.
- Icons: inline SVG with `aria-hidden="true"`; icon-only buttons need `aria-label` + `title` (incl. shortcut, e.g. `title="Switch day / night · D"`).
- IDs in kebab-case; data hooks via `data-*` (e.g. `data-uld="AKE12345EK"`, `data-nav="alerts"`).
- 2-space indentation; attributes in order: `class`, `id`, `data-*`, `aria-*`, others.

### 3.2 CSS
- Load order: `tokens → base → layout → components → pages/<page>`.
- Class naming: short, lowercase, reference-style (`.qc`, `.ms .k`, `.sv-ch`). New components: `kebab-case` block + short child names (`.uld-card .id`). State classes: `.on`, `.sel`, `.open`, `.ack`, `.full`; severity modifiers `.p1 .p2 .p3 .ok .gap`.
- Only token values for colour, radius, shadow, font family. Spacing uses the scale in `Design.md §5`.
- Prefer `box-shadow: inset 0 0 0 1px var(--edge)` to `border` for rings.
- Use `color-mix(in srgb, currentColor 15%, transparent)` for status washes.
- No `!important` except reduced-motion and hide utilities.
- Always include `@media (prefers-reduced-motion:reduce)` guards for animations.
- Comment style like the reference: `/* ── section name ─────── */` headers, and a short *why* comment for non-obvious rules.

### 3.3 JavaScript
- Plain scripts with `defer` order (see Architecture page skeleton); each file wraps in an IIFE and exposes at most one global (`window.UI`, `window.Charts`, `window.R`, `window.MOCK`).
- `const`/`let`, arrow functions, template literals; no external libs except ECharts.
- Rendering: build HTML strings with helpers from `render.js`, then set `innerHTML` once per region. Escape any text that came from mock "user input".
- Event handling via delegation on region containers (`[data-action]`).
- Charts: always `Charts.mk(el, option)` (SVG renderer, registered for re-theme on skin toggle and resize). Read colours with `cssv('--token')`, never hex literals.
- Formatting helpers are mandatory: `R.uldId('AKE12345EK') → "AKE 12345 EK"`, `R.time(ts, tz)`, `R.ago(ts)`, `R.pct(0.873) → "87%"`.
- No `console.log` left in committed files; no `alert()`/`confirm()` — use `UI.modal()` / `UI.toast()`.

### 3.4 Content & data conventions
- ULD ID: `TTT NNNNN OO` mono; serial 4–5 digits; owner code 2 chars.
- Times: 24h `HH:MM` mono; default **IST**, toggle UTC; dates `DD MMM YYYY`.
- Confidence: integer % with band chip: ≥ 90 high (ok), 70–89 review (p2), < 70 low (gap/p1). Bands are a PRD §8 assumption (A7); read them from mock thresholds, don't scatter literals.
- Terminology (use exactly, per IA §4):
  - Serviceability: *Serviceable, Unserviceable, Quarantine, Condemned (BER)*
  - Operational: *Empty, Available, Assigned, Built-up, Loaded, In-flight, In-transit, Unknown (a missing unit), Retired*
  - Maintenance: *None, Awaiting inspection, WO open, Under repair, Awaiting RTS, Released*
  - Flags (not states): *Damage suspected (AI, shown "✦ AI damage suspected"), Missing, Misplaced, Duplicate identity, Custody mismatch, Overdue return, Dwell exceeded*
  - Parties: *Owner, Operator, Custodian* · Inventory: *Expected, Observed, Difference*
  - Severity (alerts only, FRD §13 words): *Critical, High, Medium*. Never P-codes, never "Low". Urgency is a separate ⏱ line, not a level.
  - Tasks (reviews, approvals, inspections): *Due in …, Overdue …*, no severity
- Dispositions (alerts / discrepancies): *Found, Corrected, Transferred, Written off, False positive, Waived*.
- Microcopy: sentence case, verbs on buttons ("Confirm damage", "Move to quarantine", "Resolve with disposition").
- Acronyms: spell out on first use in a tooltip, using the IA §10 glossary (the FRD leaves many undefined).

## 4. Project Structure Rules

- Follow the tree in `Architecture.md §3` exactly; new folders need an entry there first.
- File names: lowercase kebab-case (`vision-review.html`, `work-orders.js`).
- Pages reference assets with relative paths (`../css/…`, `../../css/…` for `admin/`, `mobile/`).
- `index.html` lists every page with status (Done / WIP / Planned) and its FRD IDs for reviewers.
- Docs (`*.md`) and `FRD.pdf` stay at root; keep them current. `PRD.md` holds scope + assumptions, `Task.md` is the plan, `Memory.md` the log.
- Every page must include: correct `<title>` (`<Page> · ULD Control Console`), `data-page` matching its nav key in `nav-config.js` (set `built:true` when done), breadcrumb, the shared shell, and the FRD comment.
- Sharing with the team: serve the folder as in `Architecture.md §2.1`; never send copies that drift from this folder.

## 5. Definition of Done (per screen)
- [ ] Matches `Design.md` tokens & components; side-by-side check with reference in Day and Night.
- [ ] All states shown or reachable: default, hover, selected, empty, loading/skeleton, error/fallback.
- [ ] Mock data realistic and covers edge cases (missing, duplicate, low-confidence, quarantine, late event, camera loss).
- [ ] Every FR/BR/AC listed in the page's FRD comment can be shown on screen; assumptions used are in PRD §8.
- [ ] Keyboard focus visible and logical; Esc closes overlays.
- [ ] No console errors; opens from `file://`.
- [ ] Linked from nav and `index.html`; `Task.md` + `Memory.md` updated.
