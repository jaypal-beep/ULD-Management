# Architecture.md — ULD Control Console (Static HTML Prototype)

> Scope: the architecture of the **static, clickable HTML prototype** only. No backend, API, database,
> deployment pipeline or development plan is in scope. The FRD's target system is sketched in §1.2
> purely as context, so the screens and mock data model the right things.

---

## 1. High-Level Architecture

### 1.1 Prototype architecture (what we build)

```
┌──────────────────────────────── Browser (Chrome/Edge, 1440–1920 desktop) ───────────────────────────────┐
│                                                                                                        │
│   pages/*.html ──(link)──► css/tokens.css → base.css → layout.css → components.css                      │
│        │                                                       → css/pages/<page>.css                  │
│        └──(script)──► js/session.js    (Master Admin session + "View as role" preview)                 │
│                       js/nav-config.js (menu tree, built flags, role visibility)                       │
│                       js/render.js     (R.*: ULD ID format, chips per state dimension, P1–P4, time)    │
│                       js/ui.js         (drawer, tabs, popover, toast, segmented; modal/reason dialog)  │
│                       js/charts.js     (ECharts base, gauge, re-theme + resize registry)               │
│                       js/priority.js   (PRI.*: FRD §13 priority + escalation + SLA, PRI.exceptions())  │
│                       js/queue.js      (work-queue strip; not on the Dashboard any more, kept for later)│
│                       js/inventory.js  (shared KPI sets per lens + ULD list drill-down)                │
│                       js/shell.js      (top bar, nav, breadcrumb, skin, clock, IST/UTC, search)        │
│                       js/pages/<page>.js  (renders that page from mock data)                           │
│                              │                                                                         │
│                              ▼                                                                         │
│                       data/*.js  (mock datasets as window.MOCK.*, no fetch, works from file://)        │
│                                                                                                        │
│   localStorage (via safe store wrapper): skin, tz, view-as role, last page                             │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
  External CDN: Google Fonts (Roboto, Roboto Mono) · ECharts 5.4.3 (cdnjs)
```

Key decisions:
| Decision | Rationale |
|---|---|
| **Multi-page static HTML** (one file per screen) | Opens by double-click (`file://`), easy to review and share, maps 1:1 to the IA. |
| **Shared shell injected by `shell.js`** | Top bar + nav are defined once; each page has `<div id="app" data-page="dashboard">`. |
| **Mock data as JS globals** (`data/*.js`), not JSON fetch | `fetch()` is blocked on `file://`; JS globals work everywhere without a server. |
| **Seeded generator for the fleet** | `data/ulds.js` builds 620 ULDs from a fixed seed, so every page shows the same numbers. |
| **CSS custom properties** from the reference | Exact visual parity, instant day/night switch via `data-view` on `<html>`. |
| **Vanilla JS, no framework, no build** | Prototype speed, zero tooling, readable by designers and BAs. |
| **ECharts with SVG renderer** | Same as the reference; crisp and re-themeable. |
| **Master Admin session by default** | `js/session.js` holds `{user:'Master Admin', role:'master-admin', viewAs:null}`; `nav-config.js` shows everything for master-admin; "View as role" sets `viewAs` to filter nav and presets. |
| **One priority engine** | `js/priority.js` turns FRD §13 severities into P1–P4 with escalation and SLAs, so every screen ranks exceptions the same way. |
| **Interactions simulated client-side** | Confirm/override, acknowledge, adjust and so on mutate in-memory mock data + toast; reset on reload. |
| **FRD gaps shown as assumptions** | Where the FRD is silent, screens follow PRD §8 assumptions; nothing extra is invented. |

### 1.2 FRD target system (context for data modelling only, not planned)

```
 CCTV / Cameras ─► Video Analytics / CV Platform (OCR, direction, damage) ─┐  primary
 RFID / BLE / UWB / GPS (supplementary) ───────────────────────────────────┤  supplementary
 Mobile App (fallback + inspection, offline queue) ────────────────────────┤  fallback
 CPM / UCM / SCM / LUC messages · WMS · AODB/TAM/APOC · Airline DCS ───────┘  messages
                                    │
                                    ▼
             Event ingestion & normalisation (source precedence, dedupe, late events — BR-007/008)
                                    │
        ┌──────────────── ULD Core Domain ─────────────────────────────────────────────────────┐
        │ ULD Master · Location · Tracking Event · Flight Link · Inventory/Reconciliation      │
        │ Inspection · Damage · Work Order · Transfer · Alert · Audit · Camera/Model            │
        └───────────────────────────────────────┬───────────────────────────────────────────────┘
                                                ▼
             Web Console (this UI) · Mobile App · Reports/Exports · SSO/RBAC · Notifications
```

### 1.3 FRD interfaces → how the prototype shows them
FRD §9 lists only five interfaces; the rest come from §1 and FR-033. All are shown as mock status cards on Admin › Integrations.

| Interface | Direction | FRD §9? | Prototype representation |
|---|---|---|---|
| Video Analytics / CV Platform | In | ✔ (primary) | Tracking events with camera ID, confidence, bounding box, evidence still |
| Warehouse Management System | Both | ✔ | Expected stock source; WMS assignment in ULD timeline |
| CPM / ULD control messages (UCM, SCM, LUC) | In | ✔ (CPM only) | Expected stock source; message events (`MSG`) |
| Mobile App | Both | ✔ | `pages/mobile/*` + `MOB` events + offline queue |
| Identity / SSO | In | ✔ | Mock session, roles, View as role |
| AODB / TAM / APOC | In | ✗ (gap) | Flight list and bay data for Flights and flight links |
| Airline DCS | In | ✗ (gap) | Baggage ULD ↔ flight linkage |
| RFID / BLE / UWB / GPS platforms | In | ✗ (gap) | A few `RFID` / `BLE` events (PRD A5) |
| Airline maintenance system | Both | ✗ (gap) | Shown as "external WO reference" on the work order |
| Notifications (push / email / SMS) | Out | ✗ (gap) | Toasts + per-priority channel text (PRD A10) |

### 1.4 Mock data model ↔ FRD §10 entities
| FRD entity | Mock source | Status | Extra fields the prototype adds (proposed) |
|---|---|---|---|
| ULD Master | `data/ulds.js`, `data/master.js` | ✅ | tare, MGW, last/next inspection, 5 state dimensions, flags |
| Location | `data/master.js` | ✅ | capacity, named positions, authorised ULD categories |
| Tracking Event | `data/events.js` | ○ | source time + received time, "late", human-confirmed marker |
| Flight Link | `data/flights.js` (`u.flight`, `f.ulds`) | ✅ | inbound marker |
| Flight *(missing in FRD, needed by BR-013)* | `data/flights.js` | ✅ | flight no., direction, STA/STD, port, aircraft, reg, bay, operator |
| Party: Owner / Operator / Custodian *(missing)* | `data/master.js` | ✅ | type, interline agreements |
| Inventory Snapshot / Exception | `data/ops.js` (reconciliation) | ◐ | — |
| Inspection / Damage | `data/inspections.js`, `data/damages.js` | ○ | damage status (Suggested / Confirmed / Rejected) |
| Vision Detection *(missing — review item)* | `data/ops.js` (reviews) | ◐ | kind, alternates, review status |
| Maintenance Work Order | `data/ops.js` (work orders + per-unit defect, found-by, WO age) | ◐ | WO status (PRD A2), owner approval, external ref |
| Inventory Audit | `data/audit.js` | ○ | — |
| Transfer | `data/transfers.js` | ○ | — |
| Alert | `data/ops.js` (alerts) + `js/priority.js` | ✅ | P1–P4, escalation reason, SLA, lens |
| Approval *(missing)* | `data/ops.js` (approvals) | ✅ | kind, requester, old → new, reason |
| Audit Trail | `data/audit-log.js` | ○ | — |
| Camera / Vision Model | `data/master.js` | ✅ | purpose (OCR / damage / flow) |
| Checklist template, Zone rules, Source precedence *(missing)* | `data/master.js` | ○ | shown on Admin pages |

Status: ✅ in mock data · ◐ partly · ○ to add when its screen is built.

---

## 2. Technology Stack (prototype)

| Layer | Choice | Version / Note |
|---|---|---|
| Markup | HTML5, semantic elements, ARIA where interactive | — |
| Styling | Plain CSS3 with custom properties, `color-mix()`, CSS Grid/Flex, `backdrop-filter` | No preprocessor |
| Script | Vanilla JavaScript (ES2017+, IIFE, `defer` scripts, no modules for `file://` safety) | No framework |
| Charts | Apache ECharts | 5.4.3 via cdnjs, `renderer:'svg'` |
| Fonts | Roboto 400/500/700, Roboto Mono 400/500/700 | Google Fonts |
| Icons | Inline SVG, Lucide-style line icons (24 grid, stroke 1.9–2.2) | Inline in `nav-config.js` / pages |
| Images | Mock camera stills / ULD photos (synthetic, no identifiable people) | `assets/img/`; most stills are drawn as SVG |
| Persistence | `localStorage` for UI preferences only, through a safe `store` wrapper | — |
| Browser support | Latest Chrome / Edge (primary), Firefox (secondary) | `color-mix` needs modern browsers |

Explicitly **not** used: React/Vue/Angular, Tailwind/Bootstrap, npm build, backend, maps/GIS or 3D (the map view was removed from scope on 15 Oct 2026).

### 2.1 Running and sharing the prototype
| Need | How |
|---|---|
| Quick look | Double-click `index.html` or `pages/dashboard.html` (`file://`). |
| Local server | `python -m http.server 8765` (config in `.claude/launch.json`) → `http://localhost:8765/` |
| Share on the office network | From `basic_html/`: `npx http-server . -p 5500 -a 0.0.0.0 -c-1` → teammates open `http://<your-PC-IP>:5500/` (on 15 Oct 2026: `http://172.20.18.63:5500/`). `-c-1` turns caching off so refresh shows the latest edits. |
| If teammates can't connect | Allow Node.js through Windows Firewall for Private/Domain networks, or open inbound TCP 5500. Only works while this PC and the server are running, and only on the same network/VPN. |

---

## 3. Folder Structure

✅ exists · ○ planned (created when its task in `Task.md` starts) · ⊘ out of scope (kept on disk, not linked, no further work)

```
basic_html/
├── index.html                      ✅ Page index with status (Done / WIP / Planned)
├── FRD.pdf                         ✅ Source FRD (FRD-ULD-CV-001 v1.0)
├── PRD.md · Architecture.md · Rules.md · Design.md · Task.md · Memory.md        ✅
├── Flow.md                         ✅ Ramp app flows M0–M10 with FRD §11 traceability
├── UIUX_Information_Architecture.md                                             ✅
├── UX_Research_Live_Map.md         ⊘ Research for the removed map view (kept for reference)
├── .claude/launch.json             ✅ Local server config (port 8765)
│
├── pages/
│   ├── dashboard.html              ✅ Operations Dashboard
│   ├── map.html                    ⊘ Live Map — removed from scope
│   ├── uld-list.html               ✅ ULD Registry list
│   ├── uld-detail.html             ✅ ULD 360° (reads ?id=AKE12345EK)
│   ├── uld-register.html           ✅ Register / edit ULD (?id= prefill · ?read= camera read · ?edit= master details)
│   ├── vision-review.html          ✅ Vision Review (queue · evidence · decision)
│   ├── inspection.html             ✅ Inspections (worklist · checklist + component diagram · outcome)
│   ├── alerts.html                 ○ Alerts & Exceptions centre
│   ├── reconciliation.html         ○ Expected vs observed
│   ├── audit-session.html          ○ Inventory audit (zone count)
│   ├── workshop.html               ✅ Workshop: KPI strip, board / list, work order sheet (?wo=)
│   ├── flights.html                ○ Flight view
│   ├── transfers.html              ○ Transfers & custody
│   ├── cv-health.html              ○ Camera & model health
│   ├── reports.html                ○ Reports & analytics
│   ├── audit-log.html              ○ Audit trail
│   ├── admin/                      ✅ folder (pages ○)
│   │   ├── index.html              ○ Admin Overview
│   │   ├── approvals.html          ○ Approvals inbox (incl. retirement / write-off)
│   │   ├── integrations.html · retention.html · uld-types.html · owners.html
│   │   ├── locations.html · cameras.html · thresholds.html · alert-rules.html
│   │   └── checklists.html · users.html · roles.html · menu-assignment.html
│   └── (admin pages above ✅ 21 Oct 2026; the setup lists use js/setuplist.js)
├── mobile/
│   └── index.html                  ✅ Ramp app — one page, role-based tabs Home · Scan · Count · Inspect (Move from the unit card, Sync in the status bar) (phone frame centred on desktop)
│
├── css/
│   ├── tokens.css                  ✅ Verbatim tokens from the reference (day + night); the map field palette `--m-*` is unused
│   ├── base.css                    ✅ Reset, body, typography helpers (.mono, .lbl), scrollbars, focus
│   ├── layout.css                  ✅ #app grid, top bar, nav, stage, panels, drawer
│   ├── components.css              ✅ Buttons, segmented, chips, cards, tables, tabs, popover, toast…
│   ├── worklist.css                ✅ Two-step worklist shared by Inspections, Vision Review, Workshop, Alerts, Transfers, Approvals, Reconciliation, Flights and Inventory Audit (overview tiles + cards, item header + pager)
│   ├── console.css                 ⊘ Map chrome; reuse only `.inspector` / `.tip` rules if Registry needs them (move them to components.css)
│   ├── mobile.css                  ✅ Ramp app: phone frame, 44px+ targets, bottom tabs, bottom sheets
│   └── pages/
│       ├── dashboard.css           ✅
│       └── map.css                 ⊘
│
├── js/
│   ├── session.js · nav-config.js · render.js · ui.js · charts.js · shell.js   ✅
│   ├── priority.js                 ✅ FRD §13 priority + escalation + SLA; PRI.exceptions()
│   ├── queue.js                    ✅ Work-queue strip (unused since the Dashboard dropped it; kept for work screens)
│   ├── inventory.js                ✅ FR-70 definitions, fleet buckets, Live inventory bar, ULD list drill-down + Registry hand-off
│   ├── vision.js                   ✅ The review queue (5 kinds) and its decisions — shared by the page, the nav badge and the dashboard
│   ├── mobile.js                   ✅ Ramp app: one action queue (online = sent now, offline = kept with event time, duplicates skipped); signs as "<name> (mobile)" via ULDACT.actor
│   ├── setuplist.js                ✅ SETUP.make(cfg) — shared engine for the Administration setup lists (Registry frame, panel form, reason, history)
│   ├── persist.js                  ✅ Session state: changes survive page moves for the tab (MOCK.save, Reset prototype data)
│   ├── workshop.js                 ✅ Work-order lifecycle, next step, cost rules, checklists, inspector worklist, inspection recorder, component diagram (WSH)
│   ├── uldactions.js               ✅ Every ULD change (reason dialog → state → audit): confirm/reject AI, move, correct, transfer, quarantine, remove from flight, retire
│   └── pages/
│       ├── dashboard.js            ✅
│       ├── uld-list.js             ✅ Registry: search, views, filters, table, inspector, bulk
│       ├── inspection.js           ✅ Inspections page: worklist, checklist, diagram, outcome, keyboard
│       ├── workshop.js             ✅ Workshop page: KPIs, board, list, work order sheet
│       ├── vision-review.js        ✅ Vision Review page: queue, evidence viewer, decision panel, keyboard
│       ├── uld-register.js         ✅ Register form with live checks, duplicate / near-miss handling, edit mode
│       ├── uld-detail.js           ✅ ULD 360°: verdict, banner, Now, evidence, timeline / maintenance / alerts / audit
│       ├── map.js · map3d.js       ⊘ Live Map (removed from scope)
│       └── …                       ○ One per page
│
├── data/
│   ├── master.js                   ✅ ULD types, parties, terminals, zones, camera summary
│   ├── ulds.js                     ✅ 620 ULDs, seeded, 5 state dimensions + flags
│   ├── ops.js                      ✅ Alerts, vision reviews, work orders, approvals, reconciliation, sources, integrations
│   ├── flights.js                  ✅ Canonical flights (BR-013), ULD ↔ flight links, aircraft capacity, interline agreements
│   ├── map.js                      ⊘ Airport plan geometry (map only)
│   ├── events.js                   ✅ Per-unit history generator (consistent with current state), master attributes, audit trail
│   ├── thresholds.js               ✅ 18 settings (default, range, used by); values in M.thrVals applied on every page by persist.js / priority.js
│   ├── roles.js                    ✅ Roles × 24 permissions (None/View/Do), M.roleLog (Role Management, User Management, Audit Trail)
│   ├── users.js                    ✅ People, role, scope (terminals × owners), account state + M.userLog (User Management; also loaded by the Audit Trail)
│   ├── cameras.js                  ✅ Cameras per zone + model accuracy trend (loaded only by Camera & Model Health; changes in M.camState)
│   ├── transfers.js                ✅ Custody transfers seeded from the units as they are (loaded only by Transfers; saved in the session state)
│   └── inspections.js · damages.js · transfers.js · audit.js · audit-log.js · users-roles.js   ○
│
└── assets/
    ├── icons/                      ✅ folder
    ├── img/cam/ · img/uld/         ✅ folders (synthetic stills)
    └── maps/                       ✅ folder
```

### Navigation and history (22 Oct 2026)
- **List ⇄ one item inside a module** (Alerts, Approvals, Inventory Audit, Camera & Model Health, Flights, Inspections, Reconciliation, Transfers, Vision Review, Workshop) goes through `js/ui.js`:
  - `UI.hist(url, one)`: opening an item from its list **pushes** a history entry. Next / previous replaces it. A deep link that already points at the item does not push.
  - `UI.histBack()`: the page's own ← button and Esc step back through history when the item was opened from the list.
  - `UI.onPop(fn)`: each module redraws the right view on browser Back / Forward, without a reload, so list filters are kept.
  - `UI.itemCrumb(one)`: with an item open, the breadcrumb reads **Home › Module › item**, and the module name returns to the list.
- **Pages opened from many modules** (ULD 360°, Register ULD) use `SHELL.from(fallback, label)`. Their "‹ Back" link and breadcrumb return to the page you came from, with the item you had open (stored in `uld.from`). The fallback is the Registry with its saved filters.
- **Reports** keeps the whole report in its side panel (no item page), so it has no history entry.
- **Hidden sections** (`off:true` in `nav-config.js`, currently Administration only (Inventory and Insights re-activated 23 Oct 2026)) are only left out of the side menu. Their pages still open by URL and from links.
- **Test:** `scratchpad/pt/nav2.js` (10 modules × open → next → Back → Forward → ← → Back, and deep link → ← → Back), plus `nav3.js` for breadcrumbs and the 360° origin.

### Page skeleton (every page)
```html
<!doctype html>
<html lang="en" data-view="day">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Dashboard · ULD Control Console</title>
  <!-- FRD: FR-70, FR-71, FR-74 · AC-016 -->
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500;700&display=swap">
  <link rel="stylesheet" href="../css/tokens.css">
  <link rel="stylesheet" href="../css/base.css">
  <link rel="stylesheet" href="../css/layout.css">
  <link rel="stylesheet" href="../css/components.css">
  <link rel="stylesheet" href="../css/pages/dashboard.css">
</head>
<body>
  <div id="app" data-page="dashboard">
    <!-- shell.js injects .topbar + .nav here -->
    <main class="stage"> … page panels … </main>
  </div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/echarts/5.4.3/echarts.min.js"></script>
  <script src="../data/master.js"></script>  <!-- only the datasets this page needs -->
  <script src="../data/ulds.js"></script>
  <script src="../data/flights.js"></script>
  <script src="../data/ops.js"></script>
  <script src="../js/nav-config.js"></script>
  <script src="../js/session.js"></script>
  <script src="../js/render.js"></script>
  <script src="../js/ui.js"></script>
  <script src="../js/charts.js"></script>
  <script src="../js/shell.js"></script>
  <script src="../js/inventory.js"></script>   <!-- shared modules only where used -->
  <script src="../js/priority.js"></script>
  <script src="../js/pages/dashboard.js"></script>
</body>
</html>
```
