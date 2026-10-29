# UI/UX Information Architecture — ULD Control Console

> Detailed IA for the static HTML prototype. Covers structure, navigation, state model,
> object model, every screen's purpose / layout / content / actions, key user flows,
> role access, interaction patterns and FRD acceptance-criteria traceability. Visual specs live in `Design.md`.
>
> **Source:** FRD-ULD-CV-001 v1.0 (Draft). Updated 15 Oct 2026 after the detailed FRD review: where the FRD
> is silent or contradictory, this IA follows the assumptions in `PRD.md §8` (marked "A#").

---

## 0. Design Perspective — Master Admin

The whole prototype is designed **as the Master Admin**: the super administrator who sees every menu section, every screen and every action across all airports, owners and handlers.
- The nav shows **all** sections, including the full Administration block.
- The profile chip in the top bar reads **"Master Admin"**, and its menu has **View as role ▸** (preview of any operational role from §8). While previewing, a `--p2` amber banner shows "Viewing as ULD Inspector — Exit preview", using the same pattern as replay mode, so a preview can never be mistaken for the real view.
- Master Admin actions are still governed by the rules: every override asks for a reason and is audited; audit records stay read-only; AI suggestions still need a human confirm (the Master Admin may confirm).
- The default landing page is the **Dashboard** with the Master Admin preset: all KPIs, an admin health strip (integrations, cameras, pending approvals, users online).

## 1. IA Principles

1. **Object-centred.** The ULD is the hub object. Every flight, alert, inspection, work order, transfer and event links back to a ULD 360° page, and from there out to related objects.
2. **Role-shaped entry, shared depth.** Each role lands on its own "home" (dashboard preset), but they all drill into the same object pages, so there's one truth.
3. **Monitor → Investigate → Act → Record.** Every operational screen follows this loop: KPIs/lists/queue (monitor) → inspector/drawer (investigate) → action buttons (act) → audit event + toast (record).
4. **Three depths of detail:** *Inspector* (344px right panel, glance) → *Drill-down sheet* (880px drawer with tabs, investigate) → *Full page* (ULD 360°, Work Order: work).
5. **Vision transparency.** Wherever a value came from a camera, the UI exposes **source → confidence → evidence** in one click.
6. **Location hierarchy as navigation.** Airport › Terminal/Facility › Zone › Sub-zone › Slot, plus Apron › Bay, is both a breadcrumb and a filter, everywhere.

---

## 2. Sitemap

```
ULD Control Console
│
├── OPERATIONS
│   ├── 1. Dashboard ............................. dashboard.html
│   ├── 3. Flights ............................... flights.html
│   └── 4. Alerts & Exceptions ................... alerts.html
│
├── ULD
│   ├── 5. ULD Registry .......................... uld-list.html
│   │     ├── 5a. ULD 360° Detail ................ uld-detail.html?id=
│   │     └── 5b. Register / Edit ULD ............ uld-register.html
│   └── 6. Transfers & Custody ................... transfers.html
│
├── INVENTORY
│   ├── 7. Reconciliation ........................ reconciliation.html
│   └── 8. Inventory Audit ....................... audit-session.html
│
├── SERVICEABILITY
│   ├── 9.  Vision Review Queue .................. vision-review.html
│   ├── 10. Inspections .......................... inspection.html
│   └── 11. Workshop / Work Orders ............... workshop.html
│         └── 11a. Work Order Detail ............. work-order.html?id=
│
├── VISION
│   └── 12. Camera & Model Health ................ cv-health.html
│
├── INSIGHTS
│   ├── 13. Reports & Analytics ................. reports.html
│   └── 14. Audit Trail .......................... audit-log.html
│
├── ADMINISTRATION (Master Admin)
│   ├── 15.0 Admin Overview ...................... admin/index.html
│   ├── 15.1 ULD Types ........................... admin/uld-types.html
│   ├── 15.2 Owners & Operators .................. admin/owners.html
│   ├── 15.3 Locations & Zones ................... admin/locations.html
│   ├── 15.4 Cameras & Coverage .................. admin/cameras.html
│   ├── 15.5 Thresholds Management ............... admin/thresholds.html
│   ├── 15.6 Alert Rules ......................... admin/alert-rules.html
│   ├── 15.7 Inspection Checklists ............... admin/checklists.html
│   ├── 15.8 User Management ..................... admin/users.html
│   ├── 15.9 Role Management ..................... admin/roles.html
│   ├── 15.10 Menu Assignment .................... admin/menu-assignment.html
│   ├── 15.11 Integrations ....................... admin/integrations.html
│   ├── 15.12 Approvals Inbox .................... admin/approvals.html
│   └── 15.13 Data Retention ..................... admin/retention.html
│
└── MOBILE (fallback app, phone frame)
    ├── M1 Home / Sync status .................... mobile/index.html
    ├── M2 Scan / Enter ID ....................... mobile/scan.html
    ├── M3 Move ULD .............................. mobile/move.html
    ├── M4 Audit mode ............................ mobile/audit.html
    ├── M5 Inspect ............................... mobile/inspect.html
    └── M6 Offline queue ......................... mobile/sync.html

Global (in shell): Search (ULD ID / flight / WO / alert / user / camera), Notifications bell, Day/Night, IST/UTC, Profile chip "Master Admin" → View as role ▸ · Approvals · Sign out (mock).
```

---

## 3. Navigation Model

### 3.1 Global shell (from reference)
| Zone | Content |
|---|---|
| Nav burger (56px) | Opens a 232px labelled overlay menu from the left (closes on outside click or Esc), as in the reference |
| Brand | ● pulsing dot · **ULD CONTROL CONSOLE** · sub: `TRACKING · INVENTORY · MAINTENANCE` |
| Breadcrumb | `Home › Terminal 2 › Cargo Zone C › C-04` (location-aware pages) or `Home › ULD Registry › AKE 12345 EK` |
| Context control | Segmented zone selector (Terminal/Zone level) on location-aware pages; page tabs elsewhere |
| Header counts (mono 17) | `Total 620 · Serviceable · U/S · Missing` (live values from the mock fleet) (role-tuned; hidden < 1330px) |
| Controls | Search (pill, `/`), 🔔 Alerts (count badge p1), ☾ skin, page-specific pills (Analytics / Queue) |
| Time | IST/UTC switch + clock `15:04` `IST · D0` |

### 3.2 Nav rail sections & icons
| Section | Items (icon) |
|---|---|
| Operations | Dashboard (grid), Flights (plane), Alerts (alert-triangle, badge) |
| ULD | ULD Registry (box), Transfers (handshake / arrows-left-right) |
| Inventory | Reconciliation (scale), Inventory Audit (clipboard-check) |
| Serviceability | Vision Review (sparkle-eye, badge), Inspections (shield-check), Workshop (wrench) |
| Vision | Camera & Model Health (camera) |
| Insights | Reports (bar-chart), Audit Trail (history) |
| Administration | Admin Overview, ULD Types, Owners, Locations, Cameras, Thresholds (sliders), Alert Rules, Checklists, User Management, Role Management, Menu Assignment, Integrations, Approvals (badge), Data Retention. The reference console already has Thresholds / User / Role / Menu Assignment under "Administration"; we keep those icons and labels. |

Badges on nav items (mono 9.5 on `--p1` / `--gap`): Alerts = open critical+high; Vision Review = pending items.

### 3.3 Cross-linking rules
- Any **ULD ID** anywhere → hover tooltip (`.tip`) with 5-cell mini summary; click → Inspector (on lists) or ULD 360°.
- Any **flight** → Flight View filtered.  Any **WO-ID** → Work Order. Any **camera ID** → CV Health with that camera selected. Any **alert** → Alert drawer.
- Breadcrumb always lets you climb one level up the location hierarchy.
- "Back" on full pages returns to the originating list with filters preserved (query string).

---

## 4. ULD State Model (proposal for FRD §8 — needs sign-off, PRD A1)

### 4.1 Why a proposal is needed
FRD §8 says states must be "separate dimensions rather than one overloaded status field", but its table has only two rows:
- *Serviceable* = Available, In Use, In flight
- *Unserviceable* = Cargo Gate, Cargo Terminal, Baggage Area, Build-up, Breakdown, Staging, Workshop, Quarantine Area

The second row is a list of **locations**, which is exactly the mix-up §8 warns about. States used elsewhere in the FRD (Quarantine, Missing, In-transit, Assigned, Under maintenance, Retired) aren't defined. The prototype therefore uses the model below.

### 4.2 The five dimensions (never merged)

| Dimension | Values | Chip colour | Set by | FRD basis |
|---|---|---|---|---|
| **A. Serviceability** | Serviceable · Unserviceable · Quarantine · Condemned (BER) | ok · p1 · p1🔒 · ghost | Inspector only (AI never sets it — BR-005) | §8, FR-052–055, BR-004/005 |
| **B. Operational** | Empty · Available · Assigned · Built-up · Loaded · In-flight · In-transit · Unknown (missing) · Retired | ok/ok/p3/p3/p3/p3/p3/p1/ghost | Events (vision, messages, mobile) | §5 lifecycle, FR-70 |
| **C. Maintenance** | None · Awaiting inspection · WO open · Under repair · Awaiting RTS · Released | —/p2/p2/p3/p2/ok | Workshop / Inspector | §3.1 Maintenance, BR-010 (A2) |
| **D. Location** | Airport › Terminal/Facility › Zone › Sub-zone › Position/Slot · Apron › Bay · Aircraft · Off-airport (in transit to XXX), + *last seen* time & source | — (text) | Latest authoritative event (source precedence) | FR-021, BR-008 |
| **E. Custody / Ownership** | **Owner** (legal asset owner, e.g. EK) · **Operator** (airline flying it) · **Custodian** (handler holding it, e.g. GHA-1) | — (chain) | Master data, transfers | FR-003, BR-015, §5 stage 1 |

Derived **flags** shown as chips (not states): *✦ AI damage suspected (purple, "suggested") · Missing · Misplaced · Duplicate identity · Custody mismatch · Overdue return · Dwell exceeded*. AI damage suspicion is a flag, not a serviceability value, so the vision engine never changes the authoritative status (review fix B1, 15 Oct 2026).

**Allocation rule (BR-003):** allocatable ⇔ A = Serviceable AND B = Available AND none of the blocking flags *Missing, Duplicate identity, Custody mismatch*. ✦ AI damage suspected does not block; it warns (the flight shows At risk) until an inspector confirms or rejects it.

### 4.3 Allowed transitions (what the prototype lets you do)

**Serviceability (A)**
| From → To | Trigger | Who | Rule |
|---|---|---|---|
| Serviceable (+ ✦ flag) | AI damage candidate | System | Adds the flag only; status unchanged (BR-005) |
| ✦ flag cleared | Reject AI / "Within limits" | Inspector | Reason if rejecting AI (FR-057) |
| Serviceable → Unserviceable | Inspection confirms defect | Inspector | FR-053, FR-054; flag cleared |
| Unserviceable → Quarantine | Beyond allowable limits | Inspector / automatic | BR-004; WO auto-created |
| Quarantine / Unserviceable → Serviceable | RTS inspection passed | Inspector | Only when C = Awaiting RTS (BR-010) |
| Any → Condemned (BER) | Beyond economical repair | Workshop requests, Supervisor/Owner approves | Leads to Retired (A3) |

**Maintenance (C):** None → Awaiting inspection → WO open → Under repair → Awaiting RTS → Released → None. Work orders move New → Diagnosed → Awaiting parts/approval → In repair → Awaiting RTS inspection → Released (A2).

**Operational (B):** Empty/Available → Assigned (flight link) → Built-up → Loaded → In-flight → (arrival) Loaded → Breakdown → Empty. Any → In-transit (transfer / off-airport). Condemned → Retired (terminal, excluded from inventory counts but kept in history).

### 4.4 Lifecycles inside FRD §5 stage 1
The FRD places three party lifecycles inside the Receipt row; the IA treats them as views of dimension E:
- **Owner:** add to inventory → deploy → delete (retire) when damaged beyond repair or destroyed.
- **Operator:** take over from ground handler → fly → hand over to the receiving handler.
- **Custodian:** take over from inbound aircraft → process (breakdown/build-up) → hand over to outbound aircraft.

Lifecycle stage strip (`.segs`, 14 cells) maps FRD §5: Receipt · Storage · Inspection · Build-up · Security · Airside · Loading · Flight · Unloading · Breakdown · Return · Maintenance · RTS · Retirement.

---

## 5. Object Model (UI view of FRD §10)

```
                 ┌──────────── Owner / Operator / Custodian
                 │
 ULD Type ─── ULD Master ──┬── Tracking Events ── Camera / Device ── Location
                 │          ├── Flight Links ── Flight
                 │          ├── Inspections ── Damages ── Evidence (img/video)
                 │          ├── Work Orders ── Parts / Labour / Approvals
                 │          ├── Transfers (custody)
                 │          ├── Alerts / Exceptions
                 │          └── Audit records
 Inventory Snapshot / Reconciliation ── Exceptions ── ULD
 Inventory Audit session ── counted ULDs ── Exceptions
 Vision Detection (review item) ── Camera ── Model version ── ULD (proposed)
 Flight (canonical, BR-013) ── Flight Links ── ULD (proposed)
 Approval ── any object (override, waiver, write-off, retirement, repair cost, adjustment) (proposed)
 Config: Checklist template · Zone rules (authorised categories, capacity) · Source precedence · Thresholds (proposed)
```
Entities marked *proposed* are missing from FRD §10 but are needed by the screens (see `Architecture.md §1.4`).

---

## 6. Screen Specifications

Template for each: **Purpose · Primary users · Layout · Content · Actions · States · Links**.

### 6.1 Dashboard — `dashboard.html` ✅ rebuilt 15 Oct 2026
- **Purpose:** "What is the ULD situation right now, and what needs me?" (FR-70–74, FR-60–66, AC-016)
- **Users:** Master Admin (default); ULD Controller, Duty Manager, APOC via View as role.
- **Scope filter:** top-bar **Area** (All · T1 · T2 · Cargo · Apron · Workshop) re-cuts KPIs, distribution, ownership, ageing, maintenance and alerts. Reconciliation and approvals are airport-wide and say so.
- **Layout:**
  ```
  ┌ Live inventory: hero total + 8 gauges ───────────────────────┐ ┌ Needs       ┐
  ├ Inventory distribution (FR-71) ─────────┬ Ownership & custody ┤ │ attention   │
  │ level [Area|Zone|Gate & apron|Aircraft] │ by Owner|Custodian| │ │ Alerts ·    │
  │ + location source line                  │ Type (FR-040/046)   │ │             │
  ├ Reconciliation (FR-74) ─────────────────┼ Idle stock ageing   ┤ │ Reviews ·   │
  └ Maintenance (FR-73): pipeline · WO age vs SLA · damage categories ┘ │ Approvals   │
                                                                     └─────────────┘
  No bottom work-queue strip (removed 15 Oct 2026, see "Needs attention").
  ```
- **Live inventory (FR-70) — composition bar** (redesigned 15 Oct 2026; definitions in `js/inventory.js`, shared by every screen):
  1. **Headline:** total ULDs under management · Serviceable % against its target (amber / red only when below) · on ground · airborne · owners · "changes since shift start 14:00".
  2. **One 100% bar of the fleet**, split into exclusive buckets in health order: Available · Assigned · In-transit · Held by a flag · Unserviceable (incl. quarantine) · Missing. Each unit is in exactly one bucket, so the parts always add up to the total; the buckets and colours are the same as the distribution chart.
  3. **Legend cells** under the bar: count, share and change since shift start for each bucket (shifts 06:00 / 14:00 / 22:00 IST; counted from each unit's state at shift start, `u.was`, so it follows the area filter).
  4. **Needs action** row: Quarantine (area fullness) · Missing (norm 0) · Under maintenance (work orders past the 48 h SLA) · Unserviceable rate (norm ≤ 8%). Neutral when normal, amber / red when a norm is breached (`MOCK.kpiRules`, PRD A22).
  Every segment, cell and counter opens the ULDs behind it. Note: bar buckets are exclusive, so "Assigned" there excludes units that are also unserviceable or held by a flag (e.g. 130 vs 132 in the FR-70 definition).
  Header right: **camera uptime against the NFR target** (amber when below 99%), "updated hh:mm:ss · refresh 10 s".
- **Inventory distribution (FR-71, replaces the map — PRD A19):** stacked bars; every ULD is in exactly one bucket, in this order: Missing (last seen here) › Unserviceable › Held by a flag › Assigned › In-transit › Available. Zone and gate levels show occupancy % of capacity; ◐ marks zones partly on manual capture because a camera is out (FR-65, BR-009). The Aircraft level lists each flight with ↑ departure / ↓ arrival; clicking a flight opens the **flight sheet**. A source line under the chart shows where locations come from (camera / RFID / mobile / manual), because FR-71 says "primarily vision".
- **Ownership & custody (FR-040, FR-046, FR-003, BR-015):** tiles Owners · Held by handlers · Interline (operator ≠ owner, agreed) · Custody mismatch; the same buckets as the distribution chart grouped by **Owner**, **Operator**, **Custodian** (handler, or "In flight") or **Type**. Owner, operator and custodian are separate attributes: a unit linked to a flight is operated by that flight's airline (e.g. owner IX · operator AI), and in the air the operator also holds it. Every ULD table shows "owner · op … · held by …".
- **Flight sheet (FR-72, FR-033, BR-003, BR-013)** — opened from the Aircraft level or by searching a flight number in the top bar. Shows only what this system owns: the ULDs linked to the flight with their five states, and **ULD checks** (unserviceable / quarantined, missing, duplicate identity, owner not agreed for the operator, ✦ AI suspicion). Header reads "No ULD issues" or "n ULD issues". "Remove from flight…" goes through the reason dialog and resolves the matching alert. **No flight readiness verdict and no build-up progress:** those belong to load control (FRD §3.2, PRD A21). A full flight board is the Flight View screen (F12).
- **Reconciliation (FR-041–047, FR-74, BR-011):** snapshot = the last full hour (IST), daily run 00:00 IST; every time on the page follows the clock. Every count is a set of real units, so each cell opens its list: **Not seen** (expected by messages, not observed since the snapshot; the ones past the missing rule are Missing) · **Unexpected** (observed, no UCM / transfer / WMS record) · **Misplaced** (flag) · **Custody** (flag). Observed = ground − not seen; Expected = ground − unexpected. Unresolved = the sum of the four sets; oldest = the oldest of them; waived in 24 h from the waiver records. The zone with the largest gap raises the Inventory mismatch alert (FR-63) and the matching adjustment approval. The 24 h trend ends at the snapshot figures.
- **Idle stock ageing:** available ULDs by dwell bucket, over-limit buckets shaded (48 h, PRD A8); units past 48 h carry the *Dwell exceeded* flag (PRD A20).
- **Maintenance (FR-73, BR-005, BR-010):** pipeline of maintenance stages only, in order: ✦ AI suspected · to inspect → WO open → Under repair → Awaiting RTS. Quarantine is a serviceability state, so it is a separate tile (In quarantine · Over SLA · Released 24 h · Avg TAT). Released 24 h and Avg TAT come from release records (units that passed their RTS inspection), so the area filter applies to them. A quarantined unit always has a work order open, because quarantine follows a confirmed inspection (BR-004). Open WOs by age against the 48 h SLA; confirmed damage by component, vision-detected vs manual.
- **Needs attention (replaces the Alerts panel and the bottom work queue, 15 Oct 2026):** one full-height list of everything a person must act on, so there is one count, one acknowledge and the bell matches it.
  - Two tabs. **Alerts** = the 11 FRD §13 types only; filter All · To ack · Critical · High · Medium. **Tasks** = reviews (low-confidence OCR / unclear direction, FR-027), approvals (overrides, write-offs, adjustments, repair cost) and periodic inspections due (A13); filter All · Reviews · Approvals · Inspections.
  - **Severity = the FRD §13 word** (CRITICAL / HIGH / MEDIUM), fixed per alert type. **Urgency** is a separate amber ⏱ line ("On EK 501 departing in 1 h 35 min", "Not seen for 3 days"); urgent alerts sort first within their severity. Tasks show a neutral tag and "Due in … / Overdue …". No P-codes anywhere (Design §3.4a, PRD A9).
  - **One item per event, FRD names only.** Alerts are generated from the data: every Missing flag → *Missing ULD*, every Misplaced flag → *Wrong location* (FR-61; "Misplaced" is the flag, not an alert), every ✦ AI suspicion → *Damage detected*, every work order past its SLA → *Repair SLA breach* (FR-64), every offline camera → *Camera / sensor outage*. AI damage is not a separate review item: the Damage detected alert is the confirmation task.
  - Every item names its recipient role from FRD §13 (→ ULD Control, → Inspector + Workshop, → CV Operations, → Supervisor / Master Admin).
  - Alerts: Acknowledge in … → Resolve in … → Overdue …. Tasks: Due in … → Overdue …. The bell counts open Critical + High alerts.
  - **Grouping:** three or more non-urgent alerts of the same type collapse into one card ("14 × Damage detected", zones, how many to acknowledge / overdue) with **Show all** and **Acknowledge all**. Urgent alerts are never grouped.
  - Alert sheet: five state dimensions, recommended action, **Resolve with disposition…** / **Waive…** (BR-011, BR-006). For Damage detected: **Confirm damage…** (→ Quarantine + WO open, BR-004, AC-009/010/011; if the unit is on a departing flight a Critical *Unserviceable allocation* is raised, FR-62) or **Reject AI · within limits…** (flag cleared, override recorded, FR-057).
  - Not on the dashboard any more: per-zone dwell cards (the Idle stock ageing panel covers them) and zone-capacity cards (no FRD basis).
- **Actions everywhere:** any number, bar or row opens the ULD list behind it; approvals approve inline, reject through the reason dialog.
- **States:** live pulse; empty states per panel and per area; toasts after every simulated action.
- **Links (not built yet → toast):** Registry, Flight View, Reconciliation, Workshop, Vision Review.

### 6.2 ~~Live Map~~ — removed from scope (15 Oct 2026)
The map view is no longer planned. `map.html` is out of the nav and the page index; its files stay on disk but get no further work.
Where its jobs went (PRD A19):
| Map job | Now covered by |
|---|---|
| Distribution by terminal / zone / gate / apron / aircraft (FR-71) | Dashboard "Inventory distribution" chart → ULD list drill-down |
| Where is this ULD? (FR-020–022) | Location path + last seen (time · source · confidence) on Registry, inspector and ULD 360° |
| Wrong place / missing (FR-044, 045) | Alerts Centre + Registry saved views (Missing, Misplaced) |
| Camera coverage loss (FR-65) | Camera & Model Health + Registry "zone in manual capture" note |
| Zone occupancy / capacity | Admin Locations & Zones (capacity) + Dashboard distribution |

### 6.3 Flights — `flights.html`
- **As built ✅ 21 Oct 2026 (`flights.html`, two steps like the worklists):** overview — "Flights · ULDs linked to departures and arrivals, and the checks this system owns — build-up and readiness stay with load control" · **Check next flight with issues →** · tiles All flights · Departing in 3 h · Departures with ULD issues · Units that may not fly · AI damage to confirm · Arriving in 3 h · Departures | Arrivals | All · search (flight, airport, airline, ULD) · cards: "n ULD issues" (red) / "✦ n to confirm" (purple) / "No ULD issues" (green) + STD/STA in · flight + route · aircraft · bay · ULDs by state · the first issue. One flight — header (back, flight, Departure/Arrival, status; route · STD in · airline · aircraft · bay and apron; pager) · ULD checks (✕ may not fly: unserviceable / quarantine, missing, identity not confirmed, owner not agreed for the operator · ✦ AI damage suspected) · summary (linked, may not fly, AI to confirm, STD in) · ULD table with a check column. Right **Fix**, per problem unit: **Swap for <free unit>…** (same type, serviceable, free, no open reconciliation difference, owner the airline may fly; apron first) · **Remove from flight…** · **Inspect it →** · **Resolve in Vision Review →**. Arrivals: what arrives, nothing to fix. No readiness verdict (A21). The top-bar search opens a flight here (`?no=EK 501`); `?uld=` opens a unit's flight.
- **Purpose:** "Which ULDs belong to this flight and are they ready & serviceable?" (FR-033, 72, BR-013)
- **Layout:** left list of flights (inbound / outbound tabs, segmented; cards `.qc` with flight, STA/STD countdown, bay, ULD count, issues) · main: flight header (flight no., reg, sector, bay, chips) + ULD table (ID, type, position, contents [Cargo/Baggage/Mail], build-up status, serviceability, location, source) + segment strip of build-up progress.
- **Actions:** open ULD; flag ULD; **attempt allocate** an unserviceable ULD → blocked modal + Critical alert (demonstrates FR-62).
- **States:** flight with operator mismatch (Custody alert chip), flight without linked ULDs.

### 6.4 Alerts & Exceptions — `alerts.html` ✅ built 21 Oct 2026
- **As built (two steps, same as Inspections / Vision Review / Workshop):**
  - **Overview:** "Alerts & Exceptions · Every exception closes with a documented outcome" · **Handle next alert →** (overdue first, then severity, urgency, deadline) · seven tiles (Open alerts + the six dashboard categories: Unserviceable / Damage · Duplicate · Wrong location · Camera silence · Missing · Handler / Owner mismatch — each shows overdue, else to acknowledge, else "all owned"; click filters) · status switch **All open · To acknowledge · In progress · Closed** with counts · search (ULD, alert ID, zone) · cards: category chip + timer (Acknowledge in / Resolve in / Overdue) · ULD ID (or zone) + FRD severity word · type — what happened · ⏱ urgency · zone · age · owner ("Not acknowledged" in amber).
  - **One alert:** header (back, ULD or zone, category chip, severity chip, status chip, Escalated tag; type · alert ID · zone · raised · routed to; Open ULD 360°; pager). Left: What happened (tinted in the category colour, urgency line) → **Response time** (Raised → Acknowledged → Resolved with the targets for its severity and a bar toward the current target) → **Evidence** (camera still; two stills for a duplicate; last sighting for missing) → **The ULD now** (chips, allocatable verdict, type · location · owner · operator · held by) → **Alert timeline** (raised, acknowledged, assigned, escalated, audit started). Right **Next step:** the question for this type, Recommended action, **Acknowledge — I'm on it** (or who owns it), **Fix and close** (per type: Confirm damage / Reject AI · Record sighting · Correct location / Record manual move · Resolve in Vision Review → · Remove from flight · Transfer custody · Open the work order → · Start a zone audit; always **Resolve with outcome…**), then Assign… · Escalate… · Waive….
  - Closing through a ULD action (e.g. Record sighting) closes the alert with that outcome; closed alerts stay under **Closed** with outcome, note, who and when. Esc / J / K / A (acknowledge). Links: `?id=AL-…`, `?cat=missing`, `?uld=…`; the dashboard alert sheet has **Open in Alerts →** and its Assign / Escalate go there.
- **Original spec (kept for reference):**
- **Purpose:** triage and close every alert/exception with a documented outcome (FR-60–66, §13, BR-011).
- **Layout:** filter bar (`.pfbar`: severity, type, zone, owner, status, assigned to, age) · segmented `[Open | Acknowledged | Resolved | Waived]` · left list of `.alertcard`s grouped by severity · right detail sheet.
- **Alert types (FRD §13, 11):** with FRD severity (Design §3.4a):
  | Alert | Severity | Recipient (FRD §13) | Required action |
  |---|---|---|---|
  | Unserviceable allocation | Critical | Operations + ULD Control | Stop allocation, remove from workflow |
  | Duplicate identity | Critical | ULD Control | Investigate identity/tag/data issue |
  | Custodian / operator mismatch | Critical | Airline/GHA Manager | Escalate, update recovery plan |
  | Missing ULD | High | ULD Control | Investigate last known location/custodian |
  | Wrong / multiple location | High | ULD Control / Operations | Verify movement, update custody/location |
  | Inventory mismatch | High | Inventory Controller | Reconcile, document disposition |
  | Damage detected | High | Inspector + Workshop | Confirm, quarantine, create WO |
  | Repair SLA breach | Medium (High after 2× SLA) | Workshop Manager | Escalate, update recovery plan |
  | Camera / sensor outage | Medium | System Support / CV Ops | Restore source or switch zone to manual |
  | Vision model drift | Medium | CV Operations | Review model, schedule retraining |
  | Inbound vs outbound operator | Medium | Airline/GHA Manager | CPM / inform concerned party |
- **Prototype extras (A13):** Periodic inspection due (maintenance due), Dwell nearing/exceeded, Camera degraded, Zone over capacity.
- **Duplicate vs wrong location (A11):** one event raises only one of them. Same ID in two incompatible places at once = Duplicate identity; one sighting in an unauthorised zone = Wrong location.
- **Detail:** trigger, rule, ULD/camera link, evidence, timeline of the alert, severity (FRD §13) and urgency note, recommended action (`.rec`), recipient role, notification channel (A10).
- **Actions:** Acknowledge · Assign · Escalate · Resolve (disposition required: Found / Corrected / Transferred / Written off / False positive) · Waive (Supervisor only, reason).
- **States:** response timer on each card ("Acknowledge in 4 min" → "Resolve in 1 h" → "Overdue 12 min"; amber under 15 min, red when overdue).

### 6.5 ULD Registry — `uld-list.html` ✅ built 15 Oct 2026
- **Purpose:** find any ULD, build a working set, act on it (FR-001–007, FR-040, FR-021, FR-027).
- **Users and questions:** ULD Controller ("where is AKE 12345 EK?", "all EK containers available in Cargo Store"), Supervisor, Owner airline, Auditor.
- **Layout (one full-height panel + docked inspector):** header (result count · Export CSV · + Register ULD) → **search** (OCR-tolerant: O/0, I/L/1, B/8, S/5, Z/2; Enter on a full ID opens its 360°) + **quick views** with live counts (All · Available · Assigned · In-transit · Needs action · Unserviceable · Dwell > 48 h — the dashboard buckets) → **filter bar** (Owner · Type · Zone · Serviceability · Operational, plus *More filters*: Operator · Custodian · Maintenance · Last source · Last seen) → removable **filter chips** (incl. "From dashboard: Missing · 2") → bulk bar → table (50 per page) → pager. Top-bar Area filter as on the Dashboard.
- **Columns:** ULD ID (link to 360°, 🔒 only when blocked — not when merely in use, flag chips) · Type · Owner / op / held by · Serviceability (+ maintenance) · Operational (+ flight) · Location · Last seen (age · source · confidence; "airborne" for units in flight) · Dwell. Sortable; airborne units always sort last on Last seen / Dwell.
- **Inspector (row click):** allocatable verdict with reason, flags, the five states, owner / operator / held by, actions: Open ULD 360° · the contextual primary (Confirm AI damage / Record sighting / Correct location / Raise inspection) · Record manual move.
- **Bulk:** select rows → Export CSV · Start zone audit · Raise inspection (mock).
- **States:** unknown full ID → "AKE 12345 EK is not in the registry" + near-miss IDs (one character off) + Register; malformed text → explains the ID format; no results → Clear all filters.
- **State in the URL** (`?v=action&owner=EK…`) and kept for the 360° Back link. Dashboard drill sheets hand their list over with "Open these N in the Registry".
- **Keyboard:** J / K or ↑ / ↓ move the selection, Enter opens the 360°, Esc closes the inspector.

### 6.6 ULD 360° Detail — `uld-detail.html?id=` ✅ built 15 Oct 2026
- **Purpose:** the full truth and history of one ULD (FR-005, 027, 084, AC-017). Reading order = the questions people bring.
- **Header:** ‹ Registry (back to the same filters) · ID (22 mono) · type · owner · chips for the states and flags · **verdict** (✓ Allocatable · In use · 🔒 Not allocatable + reason) · contextual primary action + **More actions ▾** (Record manual move · Correct location · Transfer custody · Raise inspection · Move to quarantine · Request retirement).
  - Primary by state: on a departing flight while unserviceable / not agreed / duplicate → **Remove from flight**; AI suspected → **Confirm AI damage**; missing → **Record sighting**; misplaced → **Correct location**; normal on the ground → **Raise inspection**; airborne → none.
- **Banner** (one, only when exceptional, with its fix): Missing · ✦ AI damage suspected (Confirm / Reject) · Duplicate identity · Owner not agreed for the operator · In quarantine · Unserviceable · Wrong location.
- **Now:** five tiles (Serviceability · Operational · Maintenance · Location · Custody), each with *since when* and *source* → custody chain Owner → Operator → Held by (operator highlighted when it differs) → **lifecycle** strip of the 14 FRD §5 stages with the current one (missing: "last known stage") → identity & specs (type, contour, base, height, tare, max gross, serial, maker, certification).
- **Evidence:** latest camera still (synthetic SVG, no people) with the OCR box and a filled "OCR · 94%" tag, a purple "✦ AI 90%" box when damage is suspected, camera ID and time; "no camera image" when the last sighting was mobile / manual / airborne; recent camera sightings.
- **Tabs:** **Timeline** (events newest first: time · type · text · source, confidence, camera, `CAM ✓` when a person confirmed a low read, `LATE n m` when received late — kept at its real time; filter All / Vision / Other sources) · **Maintenance** (last / next inspection, work order, defect, found by; repair → RTS steps with the release button disabled until the RTS inspection) · **Alerts** (this unit's alerts with severity and urgency) · **Audit** (read-only; old → new, who, why — actions taken in the session appear at the top, highlighted).
- **Every action** (shared `js/uldactions.js`): reason dialog (with a zone / custodian field where needed) → state change → audit entry → the page switches to the Audit tab. Recording a sighting of a missing unit clears the flag and resolves its Missing alert; history before the move keeps the original zone.
- **Not found:** explains and links back to the Registry.

### 6.7 Register / Edit ULD — `uld-register.html` ✅ built 16 Oct 2026
- **Purpose:** create one master record per physical unit, once, without duplicates (FR-001, 002, 003, 004, 006, 007 · BR-001 · AC-001).
- **Entry points:** Registry "+ Register ULD" (blank) · Registry search for an unknown ID → "Register AKE 21082 EK…" (pre-filled) · a **camera read of an unregistered ID** (FR-006; `MOCK.unknownReads`, `?read=`) · ULD 360° → More actions → "Edit master details…" (`?edit=`).
- **Layout:** form left (five sections) + sticky right panel: the ID being built (26 mono), a **live checklist** (✓ / ✕ / ! / ○), "Will be created as" (states, zone, holder, source), **Register <ID>** (enabled only when every check passes) and Cancel.
  1. **Identity:** Type · Serial (4–5 digits, mono) · Owner code; type fills Category, Contour, Base, Height, Tare, Max gross (read-only, master data).
  2. **How the ID was read** (FR-004): *Camera read* (default — pick one of the unregistered reads, with camera, zone, confidence) · *Barcode / QR scan* · *Manual entry* (reason required).
  3. **Ownership & custody:** Owner and Operator fixed by the owner code; Held by (handler) chosen.
  4. **Where and state:** Zone · Initial state *Inspected on receipt · serviceable* (→ Serviceable · Available) or *Awaiting inspection* (→ Empty, out of allocation).
  5. **Make & certification** (optional).
- **Validation:** digits-only serial with an O/0, I/1, B/8, S/5 hint · **duplicate = blocking** card with "Open its ULD 360° →" · **near miss** (one character off an existing ID of the same type and owner) = warning that must be acknowledged ("I checked the label: this is a different unit") · camera read / scan / manual reason required · holder and zone required.
- **On Register:** the record is created (kept for this browser tab so the flow continues across pages), the camera read leaves the unknown list, an audit entry records who, when and how the ID was read, and the page opens the new unit's ULD 360° (lifecycle stage *Receipt*, timeline starts with *Registered*).
- **Edit mode:** the ID is locked with the reason (a wrong ID = register the correct one + request retirement of this one). Only make and certification are editable; Save goes through the reason dialog and is audited. Owner, custody, location and serviceability change only through the audited actions on the ULD 360°.

### 6.8 Transfers & Custody — `transfers.html` ✅ built 21 Oct 2026
- **As built (two steps + a guided form, same frame as the other worklists):**
  - **Overview:** "Transfers & Custody · Hand ULDs between parties with proof — custody changes only when the receiver accepts" · **+ New transfer** · tiles: Open transfers · Waiting for acceptance (oldest; red when over 2 h, to be agreed) · Disputed · No camera proof · Completed 24 h (units that changed hands) · Custody mismatch (links to Alerts, Handler / Owner mismatch) · switch **Transfers | Who holds what** · search (transfer, LUC, ULD, party). Cards: status chip (Waiting amber · Disputed red · Completed green · Cancelled grey) + waiting time · From → To + type · units · dispute reason · camera proof (✓ Seen at handover · CAM-… / No camera sighting) · zone · TR-ID. Who holds what: party · holding now · whose units (owner pills) · coming in · going out · disputed; a row opens that party's transfers.
  - **One transfer:** header (back, From → To, status, type, camera proof; TR · LUC · units · zone · sent by; pager). Left: dispute callout · **Handover** cards (From ✓ sent by → To accepted / waiting / disputed · Where) · interline warning when the receiver has no agreement for an owner · **Units** (ULD, type · owner, condition at handover, now, held by, camera time) · **Evidence** (handover still, or "the receiver's acceptance and the signed LUC are the proof") · timeline. Right: question ("Did <receiver> take every unit in good condition?" / "How is the dispute settled?") · Recommended · **Accept handover** / **Dispute…**; disputed: **Accept as handed over…** · **Raise an inspection…** · **Cancel the transfer…** · Remind · Cancel / Download LUC.
  - **Accept** moves every unit's custodian to the receiver with an audit entry per unit (shows on the ULD 360°); the owner never changes (BR-015). Dispute and Cancel keep custody with the giver.
  - **New transfer:** 1 Who (From / To; type worked out: Handover · Return to owner · Receipt from airline · Interline) · 2 Where (zones where the giver holds units, with counts; says whether cameras cover it) · 3 Units held by the giver (filter; blocked units show why: unserviceable, quarantine, missing, identity not confirmed, loaded / built-up / in transit, already in a pending transfer) · 4 Condition check (sign-off). Right: Summary (type, units, where, LUC issued on send, owner does not change), interline warning, **Send for acceptance** with the missing-item hint.
  - Links: `?id=TR-…`, `?new=1`, `?party=SGS`, `?uld=…`. Esc / J / K. No nav badge (the transfer data loads only on this page).
- **Original spec (kept for reference):**
- **Purpose:** hand ULDs between parties with proof (FR-003, 035, LUC).
- **Layout:** segmented `[Pending acceptance | Completed | Disputed]` · table (Transfer ID, ULDs, From → To, location, time, camera confirmation ✓, status) · "New transfer" drawer (select ULDs, from/to party, location, condition check, evidence, sign-off).
- **States:** camera-confirmed handover (ok chip "Seen at handover · CAM-…"), mismatch (Custody alert).

### 6.9 Reconciliation — `reconciliation.html` ✅ built 21 Oct 2026
- **As built (two steps, same frame as the worklists):**
  - **Overview:** "Reconciliation · Expected from messages and transfers vs observed by cameras and scans · last check HH:00 · daily run 00:00" · **↻ Run check now** · **Reconcile next difference →** (oldest first) · tiles Record accuracy (n of n on the ground match) · Not seen · Unexpected · Wrong zone · Wrong holder (each with its oldest; red past 3 days) · Waived 24 h · views **Differences** (cards: kind chip + open for · ULD + type · owner · Record says / Seen lines · zone) · **By zone** (expected, observed, gap ±, the four kinds, accuracy bar; a row filters the differences to that zone, shown as a removable chip) · **Trend 24 h** (expected dashed vs observed line) · **Waived & closed** (outcome, who, when) · search.
  - **One difference:** header (back, ULD, kind chip, serviceability, flags; kind · zone · type · owner · open for · found by the HH:00 check; Open ULD 360°; pager) · the difference in one sentence (record says … but …) · **What each source says**: Messages & transfers · Cameras · Scans & manual (green edge = agrees, red = disagrees) · last sighting still · the ULD now · recent events. Right **Fix**: question per kind, Recommended, then per kind — Not seen: Record sighting… · Ask for a mobile scan · **Adjust inventory…** (creates an Inventory adjustment in Approvals; the difference stays open until approved, and the page links to it); Unexpected: Confirm the arrival… · Record the transfer → · Correct location…; Wrong zone: Correct location… · Record manual move…; Wrong holder: Remove from flight… · Record the agreement… · Transfer custody… — always **Close with outcome…** (Found · Corrected · Transferred · Written off · Data error), plus Start a zone audit · Waive….
  - Closing clears the difference on the unit (and its Wrong location / Custody alert) and keeps it under Waived & closed. Links: `?id=notseen:<ULD>`, `?kind=`, `?zone=`, `?uld=`, `?view=zones`. The dashboard's "Open reconciliation" opens this page.
- **Original spec (kept for reference):**
- **Purpose:** expected vs observed, and close discrepancies (FR-041–047, 074, BR-011).
- **Layout:** snapshot selector (Live / Daily 00:00 / custom) · `.ref` strip: Expected · Observed · Matched · Missing (exp not obs) · Unexpected (obs not exp) · Misplaced · Custody mismatch · pivot table by Zone × Owner × Type with diff highlight · discrepancy list (`.tbl` with reason, age, status, disposition).
- **Actions:** Investigate (open ULD) · Adjust inventory (reason dialog, old → new) · Create exception · Close with disposition · Waive (Supervisor) · Export.
- **Sources legend:** Expected from UCM/CPM/WMS/transfers; Observed from Vision/RFID/Mobile/Audit.

### 6.10 Inventory Audit — `audit-session.html`
- **As built ✅ 21 Oct 2026 (`audit-session.html`, two steps like the worklists):** overview — "Inventory Audit · Count a zone and compare it with the record — finishing fixes the record, and anything not found goes to Approvals" · **+ New audit** (zone + reason) · **Continue counting / Start next audit →** · tiles Open audits · In progress (n of n counted) · Due today · Zones with differences (from Reconciliation, no audit planned — cards with Start audit →) · Completed 7 days (found / not found) · session cards (status chip, due / counting time, zone, progress bar, counted of expected, not expected, reason, counter). One session — header (back, zone, status, ID; reason · counter · time) · **scan field** (barcode / RFID readers type here; Enter) · **Found here, not expected** (record says another zone → moves here on finish; not in the registry → Register →) · **Expected** list to tick, switch To count | Counted | All, "not seen since the check" in red · timeline. Right **Finish**: question, progress ring, to count / not expected / started, **On finish** summary, **Finish audit** (red with "n not found…" when units are left) · Pause · Cancel. Finishing: counted Not seen / Missing units are found again (alert closed); extras moved into the zone in the record; not found → marked Not seen and one Inventory adjustment goes to Approvals; when nothing is missing the zone's Inventory mismatch alert closes. Started from Alerts (Inventory mismatch), Reconciliation (Start a zone audit) and the Registry bulk action (`?new=1&zone=…`).
- **Purpose:** zone-by-zone or airport-wide physical count (FR-048, AC-007).
- **Flow:** Start audit (scope, zone, auditor) → live count panel (camera-assisted count + mobile scans streaming in) → result: Expected / Observed / Difference with list → Submit → exceptions auto-created.
- **States:** zone with partial camera coverage → "Mobile scan required for Sub-zone C-07" gap note.

### 6.11 Vision Review — `vision-review.html` ✅ built 16 Oct 2026
- **Purpose:** people decide what the vision engine is not sure about; the AI never changes a record by itself (FR-027, FR-054, FR-052, FR-006, FR-007, FR-020, FR-057 · BR-005 · AC-008, AC-009).
- **Who:** CV Operations (ID reads, unknown IDs, duplicates, direction) and ULD Inspector (AI damage). The decision panel names who decides.
- **One queue, five kinds** (`js/vision.js`, also used for the nav badge and the dashboard): ID read below the 90% auto-accept band · AI damage candidate · unknown ID (read, not in the registry) · duplicate sighting · direction unclear. Sorted urgent first (AI damage on a unit due out, duplicates block allocation), then nearest due time, then lowest confidence. Kind filter with counts; "Decided this session" log at the bottom.
- **Layout (three full-height columns):** queue (300px) · **evidence** (largest: the still, capped so labels keep a sane size, with the green / amber OCR box and purple AI box; before / at / after frames; camera · zone · time · confidence · model version) · **decision** (what the AI says, registry match with its allocatable verdict, decision buttons with their shortcut keys).
- **Decisions per kind:**
  | Kind | Decisions |
  |---|---|
  | ID read | **A** Confirm read · **C** Correct to another ID… (only registered candidates; disabled with the reason when none) · **S** Unreadable → mobile scan task · **N** Not a ULD… |
  | AI damage | **A** Confirm damage… (→ quarantine + work order; if on a departing flight, a Critical allocation alert) · **W** Within limits… · **R** Reject — false positive… |
  | Unknown ID | **E** It is <near-miss ID>… · **G** Register as a new ULD → (opens the form from this read) · **N** Not a ULD… |
  | Duplicate | **1** / **2** Sighting A / B is this unit… (clears the flag and the alert — allocatable again) · **L** Possible cloned label (raises an inspection, stays blocked) |
  | Direction | **I** Entering · **O** Leaving · **M** Can't tell → manual move… |
- **Rules:** confirmations need no reason; corrections, rejections and "not a ULD" go through the reason dialog. Every decision is audited, says what it changed, is marked "sent to the model as feedback", and the next item opens (auto-advance can be switched off). J / K move through the queue.
- **Links in:** dashboard review tasks ("Correct in Vision Review"), the ULD 360° duplicate banner, `?uld=<id>` and `?kind=damage`.
- **Empty state:** "Queue clear".

### 6.12 Inspections — `inspection.html` ✅ built 16 Oct 2026
- **Purpose:** the inspector checks a unit in person and decides its serviceability (FR-050–057 · BR-004, BR-005, BR-010 · AC-009, AC-010, AC-011, AC-013).
- **Who:** ULD Inspector (the outcome panel says so).
- **Layout (three full-height columns):** worklist (300px) · checklist with the component diagram (largest) · outcome (340px).
- **Worklist, in three groups:** **Return to service** first (a repaired unit stays out of service until it passes) · **Requested** (raised from the ULD 360°, the ramp, or a ✦ AI damage candidate — urgent when the unit is due out on a flight) · **Periodic checks** by due time. Card: tag, ULD, type · owner, why, zone · WO, due / SLA left. "Recorded this session" log with links to the work order.
- **Checklist by ULD type** (`WSH.checklist`): container — base & edge rails, side & rear panels, roof, door / curtain, door latches & locks, corner posts & frame, ID plate & markings; pallet — base sheet, edge rails & corners, net & straps, ID plate & markings. Each item shows its allowable limit and takes **Pass / Defect / N/A**; a defect asks for its type, its size in mm and an optional photo, and says **Within limits / Beyond limits** live. Cracks, missing parts and illegible markings are always beyond limits.
- **Component diagram:** clickable SVG of the container faces or the pallet top; areas turn green (pass), amber (within), red (beyond) or purple dashed (✦ AI suggested). Clicking an area jumps to its check.
- **AI candidates:** the suggested area arrives marked ✦ with the defect pre-filled; nothing counts until the inspector answers it (BR-005). Passing every check rejects the AI — that needs a reason and goes back to the model as feedback (FR-057).
- **Outcome:** suggested from the answers, chosen by the inspector. Normal: **Serviceable** (disabled when a defect is beyond limits) · **Quarantine + open work order** (BR-004 — locked out of allocation, removed from its flight, a work order opens with the damaged area, the defects and the evidence, AC-011). RTS: **Passed — ready to release** · **Failed — back to repair**. Going against the suggestion needs a reason. "I inspected this unit in person" sign-off is required. Keys: 1 / 2 / 3 Pass / Defect / N/A, J / K next / previous unit; "Mark the rest as Pass".
- **Links in:** Workshop "Do the RTS inspection →" (`?wo=`), ULD 360° (`?uld=`), dashboard periodic-inspection tasks ("Inspect now →"). Nav badge = worklist size.

### 6.13 Workshop / Work Orders — `workshop.html` ✅ built 16 Oct 2026
- **Purpose:** the repair lifecycle from confirmed defect to return-to-service (FR-073, FR-64 · BR-010 · AC-011, AC-012, AC-013 · PRD A2, A3, A23).
- **Who:** Workshop lead / Maintenance; the owner airline for approvals.
- **KPI strip (each tile filters the board):** open work orders (in-house · external) · over repair SLA · waiting on owner · waiting for parts · awaiting RTS inspection (passed · ready to release) · released 24 h (average turnaround vs the 48 h target).
- **Board:** New · Diagnosed · Parts / approval · In repair · Awaiting RTS · Released 24 h. Cards: WO, ULD, type · owner, defect, age with the SLA bar (amber < 12 h left, red rail when over), tags (✦ Vision, External, Owner approval, Parts ETA, 🔒 RTS inspection / ✓ RTS passed, Beyond repair) and the **next step**. Over-SLA cards first. Filters: Over SLA, Owner approval, Parts, Awaiting RTS, ✦ Found by vision, External MRO; WO / ULD search; Board / List toggle.
- **Work order sheet** (wide side sheet, deep link `?wo=WO-…`): stage stepper · **one primary next step** (Diagnose… → Order parts / Request owner approval… → Parts received · start repair / Start repair → Repair complete… → Do the RTS inspection → → Release to service…) · **RTS gate** always visible ("Release to service" disabled with the reason until the RTS inspection has passed, BR-010) · defect & evidence (camera still for vision finds, component diagram with the damaged area, severity, found by, opened, SLA) · diagnosis (repair, in-house / external MRO + reference, technician) · parts, labour and cost with the owner threshold bar and approval state · history · "Beyond economical repair…" → retirement request (A3).
- **Rules (A23):** labour ₹1,500 / h; owner approval above ₹50,000; beyond economical repair above 70% of the unit value (container ₹1.6 L, pallet ₹0.9 L). Diagnosing moves a quarantined unit to Unserviceable (in the workshop); releasing sets Serviceable · Available, closes the work order and its repair-SLA alert.
- **Links in:** dashboard "Open workshop", ULD 360° "Open work order", Inspections, approvals inbox (approving a repair approval moves its work order on). Nav badge = work orders over SLA.

### 6.14 Camera & Model Health — `cv-health.html` ✅ built 21 Oct 2026
- **As built (two steps like the worklists):** overview — "Camera & Model Health · Every zone needs a working camera, and the models need to stay accurate — targets: uptime ≥ 99 %, ID accuracy ≥ 98 %" · **Fix next camera →** (silent first) · tiles Coverage uptime 7 d (→ By zone) · Offline · Degraded · Zones on manual capture · OCR accuracy 7 d · Damage precision (→ Models) · views **Cameras** (Needs attention | All; cards: status chip, silent for / last read, camera ID, zone, what is wrong, uptime · accuracy · reads/h, zone coverage line) · **By zone** (cameras, online, degraded, offline, coverage bar, Automatic / ◐ Manual) · **Models** (OCR and damage cards with the 7-day line against the dashed baseline, Schedule retraining…, Review queue →; where accuracy is low by zone; link to the drift alert). One camera — header (back, camera, status, manual-capture and ticket tags; zone · position · silent for / last read · calibrated) · what is wrong (+ its alert) · last frame or striped **No signal** · four figures · reads per hour over 24 h (silent hours red) · zone coverage grid of every camera (click to switch) with the neighbours that still see the area. Right **Fix**: Switch zone to manual capture… / Back to automatic… · Raise a field ticket… · Schedule recalibration… · Mark restored… (closes the Camera / sensor outage alert; leaves manual capture when the zone is whole again). Cameras are generated per zone from `data/cameras.js` (190), the two silent ones are the ones the outage alerts name; changes live in `M.camState`.
- **Original spec (kept for reference):**
- **Purpose:** trust the eyes (FR-65, NFR camera uptime ≥ 99%, accuracy ≥ 98%).
- **Layout:** KPI gauges (Coverage uptime, OCR accuracy 7d, Damage precision, Pending reviews) · camera grid (thumbs `.sv-th` with health dot, zone, last event) · table (Camera ID, zone, status, uptime, detections/h, accuracy rolling, last calibration) · model panel (version, deployed date, drift line chart vs baseline dashed).
- **Actions:** Switch zone to manual capture · Acknowledge outage · Schedule recalibration (mock).

### 6.15 Reports & Analytics — `reports.html` ✅ built 21 Oct 2026
- **As built (two steps, in the ULD Registry frame):** overview — header "Reports · 10 reports · data as of HH:MM" + Export headline figures · standard tabs All reports · Inventory · Maintenance · Tracking & vision · Operations (counts) · search + **Period** dropdown (Last 24 h · 7 days · 30 days) · **Headline figures** — the nine FRD §3.1 measures (inventory ageing, idle over 48 h, cycle time, loss rate, damage rate, utilisation, repair cost, vision accuracy, reconciliation accuracy), each with value, a sparkline and the change against the previous period (green when better, red when worse); a figure opens its report · **Report catalogue** cards (category chip, title, the question it answers, one live figure). Reports: Inventory by owner, type and location (Group by owner / type / zone) · Dwell & ageing · Missing & loss rate · Damage rate & categories (vision vs inspection) · Repair cost & turnaround · Utilisation & cycle time · Reconciliation history · Vision accuracy by camera & zone · Alert response performance · Audit & override log (opens the Audit Trail). One report — header (back, title, category chip, question; Schedule e-mail… · PDF · XLSX (mock) · **Export CSV** real) · standard dropdown filters (period, owner, zone, group by) + Clear all · four key figures · chart · table (60 rows on screen, the export has them all). Figures come from the live record; trends before today are modelled and end at today's value. Deep link `?r=repair&period=30d`.
- **Original spec (kept for reference):**
- **Purpose:** the FRD §3.1 analytics scope plus FR-75 exports (the FRD has no analytics FRs; A4).
- **Analytics strip (top):** KPI tiles for the FRD §3.1 list: inventory ageing · dwell time · cycle time · loss rate · damage rate · utilisation · repair cost · vision-detection accuracy · reconciliation accuracy. Period selector (24 h / 7 d / 30 d), each tile with a sparkline.
- **Catalogue cards:** Inventory by owner/type/location · Dwell & ageing · Missing/loss rate · Damage rate & categories (vision vs manual) · Repair cost & TAT · Utilisation/cycle time · Reconciliation history · Vision detection accuracy per camera/zone · Alert SLA performance · Audit/override log. Each: preview (chart + table), parameters (`.pfbar`), Export CSV / XLSX / PDF (mock toast, "where permitted" by role).

### 6.16 Audit Trail — `audit-log.html`
- **As built ✅ 21 Oct 2026 (`audit-log.html`):** read-only, so a timeline instead of two steps, in the same frame — "Audit Trail · Every change, who made it, when and why — read-only; a correction is a new entry, never an edit" · **Export CSV** (the filtered entries) · tiles Changes · 24 h · Overrides & waivers · Approvals decided · Location & custody · Serviceability & repair · People active · 24 h · filters: record type (ULD, work order, alert, approval, transfer, reconciliation, inventory audit, inspection, Vision Review, camera), person, period (1 h · 24 h · 7 days · All), search. Rows grouped by day: time + age · who (initials; ⚙ for System) · type chip + record · action with ~~before~~ → **after** · “reason”; overrides / waivers / rejections flagged red. Side panel: when · who · entry ID · Before → After · reason · note · Open the record → · All entries for this record · the same record's other entries · 🔒 append-only note (BR-012). Built from M.audit, work-order history, alerts (raised, acknowledged, assigned, escalated, closed), approvals (requested, decided), transfers, reconciliation waivers and closures, audit sessions, inspection records, Vision Review decisions and camera actions. J / K move the selection. Linked from the ULD 360° Audit tab ("Open in Audit Trail →", `?q=<ULD>`).
Immutable table: time · user/system · entity · entity ID · action · old value → new value · reason · source. Filters, export. Lock icon + "Read-only" header (BR-012).

### 6.17 Administration — `admin/*.html` (Master Admin core)
**Admin Overview (`admin/index.html`):** KPI tiles (Users active, Roles, Zones, Cameras online %, Integrations healthy, Pending approvals, Config changes 24h) · integration status cards (CV platform, AODB/TAM/APOC, WMS, CPM/UCM, DCS, SSO, each with a health dot and last message time) · recent configuration changes (audit excerpt) · quick links to every admin page.
**Approvals Inbox ✅ built 21 Oct 2026 (`pages/admin/approvals.html`, same two steps as the worklists):** overview — "Approvals · Changes that need a second person — nothing happens until you decide", **Decide next request →**, tiles Waiting for you · Repair cost · Write-off & retirement · Damage override · Inventory adjustment (overdue in red; target 2 h, to be agreed), switch **Waiting | Decided**, search; cards show kind chip, due, ULD (or zone), the amount / impact (₹ estimate, unit value, mm measured, −n units), the request, *now → after you approve*, requester and age. One request — header (back, ULD or zone, kind, Waiting / Overdue, serviceability; who asked, who decides — the owner airline for repair cost; pager) · the request · **What changes** (Now → After you approve + the figure) · evidence per kind: repair = cost table + a scale with the owner threshold, the beyond-repair line and the unit value; write-off = unit value, quote, beyond-repair line, work order; damage override = the AI still beside the inspector's measurement against the limit; inventory adjustment = the zone count and each unit not found · the ULD now · timeline. Right: question, Recommended, due, **Approve…** / **Decline…** (reason dialog), Ask for more… (logged, stays waiting), link to the WO / ULD / Alerts. Approving acts on the record: repair → WO back to Diagnosed (approved) so parts / start follow; write-off / retirement → unit Retired, WO closed as written off; damage override → AI flag and Damage detected alert cleared; inventory adjustment → Inventory mismatch alert closed. Decided requests stay under Decided with the reason and the effect. Links `?id=AP-…`, `?kind=repair`, `?wo=WO-…`.
**Original note:** overrides, waivers, write-offs, retirements (A3), repair approvals over the cost threshold, inventory adjustments, cross-airline transfers. Each row shows requester, object, old → new, reason, age (P3, P2 after 2 h); actions are Approve / Reject (with a reason).
**Integrations:** per-interface direction, status, last message, error count, message log (mock).
**Data Retention:** retention periods per record type (events, evidence images/video, audit, work orders).

Common pattern: list table + right edit drawer + "Changes are audited" note.
| Page | Key fields |
|---|---|
| ULD Types | Code, category (container/pallet), contour, base dims, tare, MGW, checklist template |
| Owners & Operators | Code, name, type (airline/lessor/handler), contact, agreements (interline allowed with…) |
| Locations & Zones | Tree editor (Airport › Terminal › Zone › Sub-zone › Slot), type, capacity, geofence, mapped cameras, authorised ULD categories |
| Cameras & Coverage | Camera ID, zone coverage, purpose (OCR/damage/flow), status, calibration |
| Thresholds | Confidence bands (auto-accept ≥ 90, review 70–89, low < 70), dwell limit per zone (48 h), missing threshold (P1 after 72 h), alert SLA per priority, repair SLA (48 h), camera silence (5 min), owner repair-cost threshold. All marked "Default — pending sign-off (PRD A7/A8)" |
| Source precedence (BR-008) | Matrix: attribute (identity, location, flight association, serviceability, maintenance) × source rank (CAM, RFID, BLE, UWB, GPS, MOB, MAN, MSG); vision first where covered |
| Alert Rules | Alert type, trigger, severity, recipients, escalation |
| Checklists | Template per ULD type/component, items, evidence required |
| Users / Roles / Menu Assignment | as reference nav: user list, role-permission matrix, menu visibility per role |

- **Setup lists — shared engine (`js/setuplist.js`, 21 Oct 2026):** every master-data screen is the ULD Registry frame — header (hint · Export CSV · + Add …) · tabs with counts · search + dropdown filters with counts (counts follow the other filters) · table with pager · the record docked on the right on click (chips, verdict line, label/value sections, change history, one primary action). The same panel holds the add / edit form (errors under each field after the first Save; codes can't change after creation). Every save lists old → new and asks for a reason; changes go to `M.setupLog` (Audit Trail "Setup list") and the edited list is kept for the session (`M.setupKeep` → `M.setupData`, restored by persist.js, indexes rebuilt by `M.reindex`). Deep links `?id=`, `?tab=`, `?new=1`, `?<filter>=`.
- **ULD Types — as built ✅ 21 Oct 2026 (`admin/uld-types.html`):** "N types in use · N units · N retired". Tabs: All types · Containers · Pallets · No units yet · Retired; Owner filter. Table: type (code + name) · category chip · contour + base/height · tare · max gross · units + % serviceable · status. Panel: units, % serviceable, in repair, in flight · Specification (with payload = max gross − tare) · Who owns them · history. Actions: Open N units in the Registry → (`uld-list.html?type=`) · Edit · Retire type (blocked with a message while any unit uses it) / Bring back. Add: code (3 letters, unique), name, category, contour, base, height, tare, max gross (must exceed tare).
- **Owners & Operators — as built ✅ 21 Oct 2026 (`admin/owners.html`, setup-list engine):** "N airlines · N ground handlers · N suspended". Tabs: All parties · Airlines · Ground handlers · Custody issues (red — custody/operator alerts on their units or a disputed handover) · Suspended; "Interlines with" filter. Table: party (code + name) · kind chip · owns · holds now · people · repair approval above (airlines; "default" when they use the Thresholds value) · status. Panel: owned/held summary, Details (contact, limit, interline partners), Holding for (handlers), People who sign in for them (→ User Management), Open handovers (→ Transfers). Actions: Open their units in the Registry (`?owner=` / `?custodian=`) · People → (`users.html?org=`) · Edit · Suspend (blocked while they own or hold units) / Reactivate. **An airline's own repair limit is used by the Workshop** (`WSH.threshold`), falling back to the default.
- **Locations & Zones — as built ✅ 21 Oct 2026 (`admin/locations.html`, setup-list engine):** "BOM · 5 areas · N zones · capacity N units". The tree is the area tabs (All zones · Terminal 1 · Terminal 2 · Cargo Complex · Apron · Workshop & Quarantine) + Near or over capacity (red) + Closed; filters Used for · Accepts. Table grouped by area: zone (area dot, name, code) · area + use · units now with a fill bar (green / amber ≥ 90% / red over) · accepts chips · cameras online/total with offline (manual capture) or degraded · status. Panel: places used and free · Details · Cameras · Here now (by serviceability, idle past dwell) · By owner. Actions: Open N units in the Registry (`?zone=`) · Count this zone (Inventory Audit `?new=1&zone=`) · Edit · Close zone (blocked while units are there) / Reopen. Capacity can't be set below the units there now. Edits apply everywhere (zone names and capacity via `M.zoneById`).
- **Cameras & Coverage — as built ✅ 21 Oct 2026 (`admin/cameras.html`, setup-list engine):** the camera register (setup side; health and fixes stay in Camera & Model Health). "190 cameras · N online · N zones covered · N zones with no working camera". Tabs: All · Online · Degraded (amber) · Offline (red) · Calibration due (> 60 days) · Switched off; Zone and Used for filters; problems first, 50 per page. Table: camera + position · zone · used for (Reads IDs / Spots damage / Counts in-out) · calibrated · reads per hour · status + why. Panel: Setup · Health · Same zone (links). Actions: Health and fixes → (`cv-health.html?id=`) · Edit (zone, position, uses) · Switch off (warns when it's the last working camera in the zone → manual capture) / Switch on · + Add camera (ID pre-filled from the zone). Switched-off cameras drop out of Camera & Model Health.
- **Alert Rules — as built ✅ 21 Oct 2026 (`admin/alert-rules.html`, setup-list engine, no Add — one rule per alert type):** "N of 11 rules on · N alerts open now". Tabs: All rules · Critical · High · Medium · Nobody to escalate to (red) · Switched off; filters Goes to (role) · Area. Table: alert + trigger (thresholds quoted live, e.g. "Not seen anywhere for longer than 72 h") · severity chip · goes to + channel · escalates to + after N min · open now · status. Panel: trigger · Who and how · Severity and clocks (severity fixed per type; clocks from Thresholds) · Open now (→ Alerts) · Last 24 h. Edit: goes to (roles), channel (In-app / Push / Push + sound / E-mail — Critical needs Push), escalates to, after N min. Critical rules can't be switched off. Open these alerts → `alerts.html?q=<type>` (Alerts now reads `?q=`).
- **Inspection Checklists — as built ✅ 21 Oct 2026 (`admin/checklists.html`, setup-list engine):** "7 items for containers · 4 items for pallets · used on every inspection". Tabs: All items · Containers · Pallets · Structural · Removed; filters Part · Evidence. Table in screen order: # · item + acceptable-when · for (chip) · largest defect (≤ N mm / none allowed) · evidence · if it fails (Major structural / Moderate) · part. Panel: The rule (incl. what always fails) · When it fails (work-order severity, repair-kit part, evidence) · Order on the screen. Actions: Edit · Move up / Move down (logged, no reason — the rule doesn't change) · Remove (keeps at least 2) / Put back · + Add item. A size limit requires Measurement as evidence. **The Inspections screen asks exactly this list** (`M.checklists` in workshop.js; structural items raise Major work orders via `WSH.isStruct`).
- **Integrations — as built ✅ 21 Oct 2026 (`admin/integrations.html`, setup-list engine):** "N connected · N with problems · N not connected yet". Tabs: All · Connected · Problems (red) · Not connected yet · Paused; filters Direction · Method. Problems first. Table: system + what it carries · direction + method · last message · messages today · status. The FRD's **interface gaps** (RFID/BLE gateway, airline ULD owner feed, MRO vendor, Finance/ERP) are listed as "Not connected yet" with a "Gap in the FRD" chip — visible, not hidden. Panel: Connection (direction, method, endpoint, contact) · Traffic. Actions: Send the queued messages (lagging) · Test connection (logged) · Pause / Resume · Edit · + Add connection. Fixing a connection here clears its row on the Admin Overview.
- **Data Retention — as built ✅ 21 Oct 2026 (`admin/retention.html`, setup-list engine, no Add):** "12 data classes · N TB stored · N on legal hold · purge runs nightly at 02:00". Tabs: All data · Evidence & video · Records · People · On legal hold (amber) · At the minimum; filter At the end. Table: data + what it holds · kept for (+ minimum) · then (Delete / Move to archive / Anonymise) · stored · basis · status. Panel: Policy (minimum and its basis, append-only) · Storage (next purge). Edit keep-for / unit / then — can't go below the minimum; the audit trail can only be archived, never deleted. Put on legal hold (reason → nothing purged) / Release the hold.
- **Source Precedence — as built ✅ 21 Oct 2026 (`admin/source-precedence.html`, setup-list engine; new nav item after Thresholds):** "5 attributes · 8 sources · when sources disagree, the first one listed wins". Tabs: All attributes · Vision first · A person decides; filter Uses (source). Table: attribute + what it covers · the order as numbered source chips (1 · CAM › 2 · UWB …) · why. Panel: the order as a list with ↑ ↓ × per source, Not used (+ add), and for Location where locations come from right now. Every reorder / add / leave-out shows old → new order and takes a reason; putting vision above an inspector for Serviceability opens the red dialog and the verdict warns.
- **Menu Assignment — as built ✅ 21 Oct 2026 (`admin/menu-assignment.html`, ULD Registry frame):** header "Menu Assignment · 27 menu items · 11 roles · N changed from default · N mismatches with Role Management" + Role Management →. Tabs = menu sections with counts + Mismatches (amber). Search + Role dropdown (one column). Grid: menu items (with icons, grouped by section) × roles, ● shown · · hidden, amber ! where the menu and the permissions disagree. Clicking a role (header or cell) docks **their sidebar as they'll see it**, a switch per item; changed items tinted with "was …", mismatches explained ("no permission there — empty screen" / "can work there — hidden"). Save (reason, people affected) · Discard · Preview as role (opens the Dashboard with only that menu) · Match the permissions (one click fixes the mismatches as a draft) · Back to default · Permissions →. Defaults per role live in `MENU_DEFAULT` (nav-config.js); custom roles default to the screens their permissions reach. Saved menus `M.menuVis` are used by the shell while **View as role** is on (`menuFor`); choosing or exiting a preview reloads the page so the menu is rebuilt. History `M.menuLog` → Audit Trail "Menu".
- **Thresholds Management — as built ✅ 21 Oct 2026 (`admin/thresholds.html`, ULD Registry frame):** header "Thresholds Management · 18 settings · N changed from default · N waiting for sign-off" + Export CSV. Tabs with counts: All settings · Camera reads · Location & dwell · Alert response · Repair & cost · KPI norms · Waiting for sign-off (amber). Search + "Used by" dropdown (screens, with counts). Table: setting + what it does · value (accent when changed) · default · used by · status (Default · waiting for sign-off / Changed · not signed off / Signed off) · last changed. Clicking a row docks the setting: what it does, the value large, a slider over the safe range with a tick at the default, the exact value field, and a live **impact line from today's record** (e.g. "24 open work orders already older than 36 h", "Now 91.4% — the tile would read amber"). Then Sign-off, Used by, Safe range, History. Actions: Save (reason; red dialog when the value is more than 30% of the range away from the default) · Discard · Sign off (name + reason) · Back to default · History in Audit Trail. Switching setting or closing with an unsaved value is blocked. **Saved values really apply:** `M.thrVals` is saved in the session and applied on every page — alert clocks (`PRI.applyThr`), auto-accept band, repair SLA, owner cost limit and the Dashboard KPI norms (`M.applyThr`). A change clears the sign-off. Deep links `?id=dwell`, `?tab=pending`.
- **Admin Overview — as built ✅ 21 Oct 2026 (`admin/index.html`):** one panel, three parts. Header "Admin Overview · BOM · N things to look at · N urgent" + Invite person + Admin changes →. **Needs your attention** (two columns when wide, red first, then amber, then blue): locked accounts · duty conflicts · approvals waiting · accounts to review · lagging integrations · cameras offline/degraded · expired invites · people without two-step sign-in · settings still on defaults — each says what it means and links to the screen that fixes it (Review / Decide / Resend / Open →). **Setup areas** as cards in four groups (Access · Rules · Master data · System), each with one key figure and a line under it. **Latest admin changes** (user and role history) → Audit Trail. Rows and cards whose screen isn't built yet show "Screen coming" instead of linking and switch on by themselves once the nav entry is built. Camera numbers come from the same list as Camera & Model Health.
- **Role Management — as built ✅ 21 Oct 2026 (`admin/roles.html`, ULD Registry frame):** header "Role Management · 12 roles · 24 permissions · N people · N with a duty conflict" + view switch **Roles / Compare all** + **+ New role**. Tabs with counts: All roles · Operations · Inspection & repair · Partners · Read-only · Duty conflicts (red). Search + "Can do" dropdown (grouped by area, counts = roles that can do it). Roles list: role chip · what it's for (duty conflict in red under it) · people · permission bar (do / see / hidden) · what it approves · last changed. Compare all: permissions (grouped: Live picture, Cameras, Inspection and repair, Custody and flights, Inventory, Approvals, Records, Administration) × roles, ● do · ◐ see · · hidden; clicking a cell opens that role with the permission outlined. The docked role is edited in place: each permission is None · View · Do (approvals No · Yes); changed rows are tinted with "was …"; the verdict line counts unsaved changes or names the duty conflict. Save says how many people it affects and asks for a reason (red dialog with its own reasons when it adds a conflict); switching role, closing or leaving with unsaved changes is blocked. Duty conflicts: open a repair + approve its cost · count a zone + approve the adjustment · override damage + approve the override · condemn a unit + approve the write-off · manage users. Master Admin is fixed (always someone who can fix access). New role = a copy of an existing one (name, purpose, start from); custom roles appear in User Management and can be deleted while nobody has them. Changes go to `M.roleLog` → Audit Trail "Role". Deep links: `?id=supervisor`, `?view=matrix`, `?can=aprepair`, `?tab=conflict`.
- **User Management — as built ✅ 21 Oct 2026 (`admin/users.html`, ULD Registry frame):** header "User Management · N active · N invites waiting · N to review" + Export CSV + **+ Invite person**. Standard tabs with counts: All people (not deactivated) · Active · Invited · Locked (red) · Needs review (amber — active but no sign-in for 30 days, BR-014) · Deactivated. Search (name, e-mail, user ID, organisation) + Role / Organisation / Terminal dropdowns with counts. Table: person (avatar in the role colour, name, e-mail) · role chip · organisation · scope (terminals, owners) · last sign-in + device ("no two-step" in red) · status; problems first. Clicking a row docks the person on the right: verdict line (can sign in / locked and why / invite expired / no sign-in for N days), Access (role + what it lets them do, terminals, owners), Account (signs records as, e-mail, phone, organisation, ID), Sign-in (two-step, last sign-in, failed tries), account history. One primary action per state — Edit access · Unlock · Resend invite · Keep access (review) · Reactivate — with Reset password, Lock, Deactivate, Cancel invite beside it; "Their changes →" opens the Audit Trail for that person, "Preview as role" uses View as role. **Invite and Edit access use the same form in the panel** (name, e-mail, organisation · role with its one-line description · terminals as toggle chips · owners all / only some · two-step sign-in, forced on for Controller / Supervisor / Auditor); an airline person is limited to their own airline's units automatically. Errors show under each field only after the first Save. Every change asks for a reason (old → new) and lands in `M.userLog`, which the Audit Trail shows as "User account" (role changes, locks, deactivations count as overrides). Deep links: `?id=U-1001`, `?tab=Locked|review|Invited`, `?role=`, `?new=1`.

### 6.18 Ramp app (mobile) — `mobile/index.html` ✅ built 21 Oct · aligned with FRD §11 and redesigned on 22 Oct 2026
**Flows:** see `Flow.md` (M0–M10, with FRD traceability and open points).

**Role in the product.** Cameras are primary (FRD §1, §3). The phone is the fallback and complementary capture path: use it where coverage is missing, obstructed or low-confidence, or where a person must confirm (FR-ULD-024, §11). For inspectors it's also the main tool for confirming or overriding AI damage (A16). The app works on the same record as the console. Everything it records is signed "<name> (mobile)", with source `MOB` and the read method.

**Scale (22 Oct 2026).** Designed for an airport holding 40,000–50,000 ULDs: grouped numbers everywhere, badges capped at 99+, search + paging on every list that can grow (Inspect, counting lists, handover check, queue, zone pickers), and a reasoned, audited **Tick all** for handovers. See `Flow.md` §4 "Big numbers".

**Frame.** One page.
- On desktop: a 390 × 844 phone frame centred on the page.
- On a phone: full screen.
- Day skin by default; night from the profile sheet.
- Touch targets ≥ 44px (main buttons 52px). Secondary text ≥ 13.5px for outdoor use (PRD: outdoors, gloves).

**Navigation**

| Element | Behaviour |
|---|---|
| Status bar | Time · amber **N waiting** or red **N failed** pill · signal bars (4G / No signal). Tapping it opens the queue sheet. Green on Home, dark on Scan. |
| Header | Screen title. On inner screens a back arrow replaces the profile chip. |
| Tabs | From the role's menu (Menu Assignment), either side of a **raised centre Scan button**: Home · [Count] · (Scan) · [Inspect] · **Me** (initials; opens the profile sheet — the profile is no longer in the header). Badges: Home = handovers + unsent actions; Inspect = your area (inspectors and workshop only). Inner screens hide the tab bar and show a **bottom action bar** with the main button and a one-line summary or the reason it's blocked. |
| Back | Each tab keeps its own stack. The header arrow and the phone's back button go one step back, then to Home, and never leave the app. |
| You're at | Required after sign-in. Re-confirmed after 30 min idle. Changed from the Home chip or the bar on Scan and Count. |
| Permissions | Actions are checked against the role's permissions (Role Management): `move`, `transfer`, `accept`, `audit`, `inspect`. If missing, a note explains instead of a disabled button. |

**Screens**

| Screen | Content |
|---|---|
| Sign in | SSO button; prototype picker for who is using the phone; "Where are you starting?" sheet (required). |
| Home | Compact green **hero**: one line "Good morning, <first name>", role · organisation, one row of chips (You're at ▾ · time left · ends HH:MM), a thin shift line, and a queue warning when actions are kept or failed. Then the **Do next** card overlapping the hero (icon, task, button; or All clear), round **quick actions** by role (Move · Hand over · Count · Inspect · Damage, each scanning with a purpose), **Your zone** card (name + status pill Room for N / Nearly full / Full / Over capacity · three labelled figures: units here, free places, cameras recording or none · "N% full · capacity C" bar · Needs a look rows or "Nothing needs a look"), **Also waiting**, **Today you**. |
| Scan | **Camera fills the top**: Barcode / QR ↔ RFID / NFC switch and a torch float on it, the frame (or the tag-reader rings) with "tap to scan", where you are along its bottom edge (zone · cameras record moves here / no camera · Change). **Tap the camera or the centre button** (which is the shutter on this screen) to scan; there is no second scan button. **Can't scan? Type the ID** panel overlaps the camera: the ID field + **Find**, and three live part tiles — **Type** (e.g. AKE = LD3 container ✓), **Serial** (4–5 digits), **Owner** (EK = Emirates ✓) — green when known, red when unknown, with a hint when the format is right but a code isn't known. Purpose banner (Move / Hand over / Damage) on the camera. Scanned today below. |
| Unit card | **Passport**: status band (green / amber / red), large ID, type · owner, chips, 2×2 facts (recorded in · last seen + source · held by (you) · flight or read by). **One message** (handover to you / missing / unserviceable / elsewhere / your pending handover / damage). **More actions** list (Move… · Hand over… · Inspect or Report damage). Main action in the bottom bar (Open handover · Record as found · Move it here · Seen here — confirm). |
| Move | **Route card** From → To (Change opens a zone list, your area first) · **What happened?** as icon tiles with a short explanation (by role) · flight (only for Load / Build-up / Stage; cleared when switching to another action) · Details: When (Now / 5 / 15 / 30 min) + photo · bottom bar reads as a sentence + Send. Earlier spec: What happened (by role) · flight (required for Load, optional for Build-up and Stage; owner-allowed flights first; operator-mismatch warning) · To (your zones with camera note, or any zone) · When (now / 5 / 15 / 30 min ago, "recorded as HH:MM") · photo · Send / Save — send later, with the reason it's blocked. |
| Report damage | Full screen (was a sheet): "stays serviceable for now" note · **What's wrong?** tiles (dent or hole · door or net won't close · torn curtain or net · ID plate unreadable · something else) · **Where on the unit?** chips (optional) · photo (recommended) + note · bottom bar sentence + **Send for inspection**. |
| Hand over | Route card From · you → To · **Who receives them?** grouped list with full names and the kind (The owner = Return to owner · Ground handlers = Handover · Other airlines = Interline, 3 + Show all) · units + **Scan another unit** · "We checked every unit together" (required) + photo · sentence + **Send for acceptance** → **Sent** screen (what happens next · Back to Home / Hand over more units). |
| Handover | Route card From → To · you · sent by/when/zone · **Check each unit N of M** (tick rows, Scan to check the next, Tick all, progress bar) · **Accept** unlocks when all are checked · **Dispute** always available · Settle and accept when disputed. |
| Count | Four stages. **Before:** zone card (Change zone · "N units should be here") + How it works (3 steps) + **Start counting**; or, with a count running, a *Count in progress* card + **Continue counting** / **Finish counting**. **Counting** (focus screen, no tab bar): header + **Finish** · big "6 of 26 found" + bar · last-scan card · tabs Still to find / Found / Not expected · type the ID · one big **Scan next unit**; back pauses. **Finish** (full screen): result in words · not-scanned ID chips + Look again · *Did you look everywhere?* (3 answer cards; skipped when all found) · note · **Send to the controller**. **Done:** big check · what happens next · **Back to Home** / **Keep scanning**. |
| Inspect | Worklist (in your area first): ✦ AI · Requested · Periodic · RTS. |
| Inspection | Progress bar (N of M checked · defects) + Mark the other N OK · AI banner · numbered item cards with OK / Defect / N/A · for a defect: type, **where on the unit**, **severity (Minor / Moderate / Major — Major always fails)**, size against the limit (kept as measured), photo + video, comment · bottom bar states the outcome · reason sheet. |
| Sheets | Reasons (chips + optional note + "can't be edited later") · Where are you · Queue (send now, waiting with event times, sent, duplicates) · Profile (skin, open the console, sign out). |

**List rows (all lists):** icon tile coloured by kind · small coloured label (what kind of task) · title = the object (ULD ID / handover / zone) · detail on up to two lines · due-time chip (red when overdue) · chevron.

**Behaviour.** One queue for every action:
- Online, it's sent at once.
- Offline, it waits with the time it happened.
- If the server doesn't answer, it's marked failed and kept until **Retry** / **Retry all** (prototype switch "Server error" in the queue sheet).
- The same thing recorded twice within 10 minutes is sent once.
- The audit note records direction (out of → into), read method, flight, evidence and "happened HH:MM, recorded HH:MM".

Moves and handovers never change custody or inventory silently: custody changes only on acceptance, and counts are finished and reconciled by the controller in the console.

**FRD §11 coverage:** all nine capabilities. See the traceability table in `Flow.md` §5.

---

## 7. Key User Flows

### F1. AI damage → quarantine → repair → return to service
```
Camera at BBA exit detects dent (conf 84%)  ──►  Vision Review item (gap)  ──►  Inspector confirms
   ──►  Inspection form pre-filled  ──►  Decision: Requires removal  ──►  Serviceability = Quarantine 🔒
   ──►  WO auto-created (New)  ──►  Workshop diagnosis/parts/labour  ──►  Awaiting RTS inspection
   ──►  Inspector passes RTS  ──►  Serviceability = Serviceable, Maintenance = Released  ──►  Audit events at each step
```
### F2. Low-confidence OCR read
Gate camera reads `AKE 1Z345 EK` (61%) → Review queue → analyst picks alternate `AKE 12345 EK` → event attached to ULD, source "CAM (human-confirmed)".
### F3. Missing ULD
Reconciliation finds expected-not-observed > threshold → Missing alert (p1) → Controller opens ULD 360° (last seen CAM-T2-C04 09:12) → checks other ULDs in that zone (Registry, zone filter) → requests mobile scan → Found → Resolve with disposition "Found – misplaced in C-07" → location adjustment audited.
### F4. Unserviceable allocation attempt
Cargo supervisor assigns PMC 45678 AI to flight AI 131 → picker shows lock, if forced → blocking modal + Critical alert to Ops + ULD Control.
### F5. Custody handover & operator mismatch
Transfer GHA-1 → GHA-2 at Apron Bay 54, camera confirms; later ULD owned by AC seen loading onto EK flight with no agreement → Custodian/Operator mismatch (p1) → Airline/GHA manager escalates.
### F6. Camera outage → manual fallback
CAM-T2-C07 silent > 5 min → Camera outage alert → CV Ops switches Sub-zone C-07 to manual capture → zone shows "manual capture" on Registry and CV Health → ramp agents get mobile prompts.
### F7. Zone audit
Start audit Zone C → camera count 46 + mobile scans 3 → Expected 52 / Observed 49 / Diff −3 → submit → 3 exceptions created.
### F8. Repair blocked at RTS, then released
Workshop sets WO to "Awaiting RTS inspection" → "Return to service" stays disabled (BR-010) → Inspector records RTS inspection (pass) → button enables → Serviceability = Serviceable, Maintenance = Released, ULD back in allocatable stock.
### F9. Beyond economical repair → retirement
Workshop diagnosis: cost exceeds value → "Request retirement" (reason BER) → Approvals Inbox (Supervisor + Owner) → approved → Condemned (BER) / Retired → removed from live counts, kept in history and loss-rate report.
### F10. Late camera event and duplicate sighting
Camera event from CAM-APR-W-03 arrives 9 min late → shown in the ULD timeline at its source time with a `LATE` tag (BR-007), current location unchanged because a newer event exists. Same ID read at Cargo Gate and Apron East within 2 min → Duplicate identity (P1) → Vision Review shows both stills side by side → analyst corrects one OCR read.
### F11. Mobile offline move
Ramp agent in a camera blind spot records a move while offline → queued with the event time → sync later → event appears as `MOB` with the original time. All ramp-app flows (M0–M10) are in `Flow.md`.

---

## 8. Role × Screen Access Matrix

`F` full · `A` act on own scope · `V` view · `—` hidden

**Master Admin = `F` on every row below (including Administration, Approvals, Audit Trail read-only).** The other columns define what the Master Admin assigns to each role, and what "View as role" previews.

| Screen | ULD Ctrl | CV Ops | Cargo | Baggage | Ramp | Inspector | Workshop | Owner | Supervisor | APOC | Admin | Auditor |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dashboard | F | V | V | V | V | V | V | V(own) | F | F | V | V |
| Flights | F | — | A | A | A | V | — | V(own) | F | F | V | V |
| Alerts | F | A(CV) | A | A | A | A | A | V(own) | F | V | V | V |
| ULD Registry / 360° | F | V | A | A | A | A | A | V(own) | F | V | F | V |
| Register ULD | F | — | — | — | — | — | — | A(own) | F | — | F | — |
| Transfers | F | — | A | A | A | — | — | A(approve) | F | V | V | V |
| Reconciliation | F | V | V | V | — | — | — | V(own) | F | V | V | V |
| Inventory Audit | F | V | A | A | A | — | — | V | F | — | V | V |
| Vision Review | A(OCR) | F | — | — | — | A(damage) | — | — | F | — | V | V |
| Inspections | V | V | — | — | — | F | A | V(own) | F | — | V | V |
| Workshop / WO | V | — | — | — | — | A | F | A(approve) | F | — | V | V |
| CV Health | V | F | — | — | — | — | — | — | V | V | F | V |
| Reports | F | F | V | V | — | V | V | V(own) | F | F | F | F |
| Audit Trail | V | V | — | — | — | — | — | — | F | — | F | F |
| Administration | — | A(cams, thresholds) | — | — | — | — | — | — | V | — | F | V |
| Mobile app | A | — | A | A | F | F | A | — | A | — | — | — |

Prototype: the Master Admin's **View as role** (profile menu) previews each column. It changes nav visibility and the dashboard preset and shows the amber preview banner.

---

## 9. Interaction Patterns

| Pattern | Where | Behaviour |
|---|---|---|
| Drill from numbers | Dashboard KPIs and charts | Clicking any number or bar opens the ULDs behind it in the drill sheet. |
| Needs attention | Dashboard right panel | Alerts (FRD severity + urgency) and Tasks (due time); filter by severity or task type; acknowledge inline; detail in the drill sheet. The horizontal work-queue strip (`js/queue.js`) is kept only for future single-purpose work screens (e.g. Vision Review, Workshop). |
| Inspector | Registry, Flights, Alerts | Row select opens 344px right panel; Esc closes; selection persists across filter changes. |
| Drill-down sheet | KPI tiles, alerts, transfers | Right 880px sheet over scrim with tabs; Esc/scrim click closes. |
| Hover card | Any ULD ID / camera ID | `.tip` after 300ms; never contains actions. |
| Reason dialog | Override, adjust, waive, retire, reject AI | Modal: action summary (old → new), reason select + free text (required), confirm button labelled with the action. |
| Toast | After every simulated action | Bottom-right, 4s, with "View audit entry" link. |
| Evidence viewer | Review queue, ULD 360°, Inspection, Alerts | 16:9 hero + thumbs; bounding boxes; frame scrubber; camera ID, timestamp, confidence. |
| Live vs replay | Dashboard, CV Health | LIVE pill & pulse; replay outlines in p2 and clock turns p2. |
| Empty / zero | All lists | Calm text + next-best action ("No open alerts — view resolved"). |
| Keyboard | Global | `/` search · `D` skin · `Esc` close · `[ ]` paging · `J/K` list nav · `A/C/R` review decisions. |

---

## 10. Content & Labelling Glossary

| Term | Definition (UI tooltip) |
|---|---|
| ULD | Unit Load Device — container or pallet used to load cargo/baggage onto aircraft. |
| Owner | Legal owner of the ULD asset (airline or lessor). |
| Operator | Airline currently operating/flying the ULD. |
| Custodian | Party physically holding the ULD now (e.g. ground handler). |
| Serviceable | Fit for operational use within allowable damage limits (CMM/ODLN). |
| Quarantine | Removed from service; cannot be allocated until released. |
| RTS | Return to Service — inspection sign-off after repair. |
| Dwell | Time a ULD has stayed in its current location. |
| Expected / Observed | Stock per messages & transactions vs. stock seen by cameras/scans/audits. |
| Confidence | Vision engine's certainty for a detection (0–100%). |
| BMA / BBA | Baggage Make-up Area / Baggage Breakdown Area. |
| UCM / CPM / SCM / LUC | ULD Control Msg / Container Pallet Distribution Msg / Stock Check Msg / ULD transfer receipt. |
| Source | Origin of an event: CAM, RFID, BLE, UWB, GPS, MOB (mobile), MAN (manual), MSG (message). |
| AODB / TAM / APOC / AOCC | Airport Operational Database / Total Airport Management / Airport (and Airline) Operations Control Centre. |
| DCS | Departure Control System (airline check-in/baggage). |
| WMS | Warehouse Management System (cargo terminal). |
| GHA / GSE | Ground Handling Agent / Ground Support Equipment (dollies, tugs, loaders). |
| CMM / ODLN | Component Maintenance Manual / Operational Damage Limits Notice (allowable damage). |
| BER | Beyond Economical Repair: repair costs more than the unit is worth → retire. |
| MRO | Maintenance, Repair and Overhaul (external workshop). |
| OCR / CV | Optical Character Recognition / Computer Vision. |
| SLA | Time allowed to acknowledge or resolve an alert or work order. |
| Late event | An event received well after it happened (e.g. delayed camera detection); kept, never discarded (BR-007). |

---

## 11. Responsive Behaviour (prototype targets)
| Width | Behaviour |
|---|---|
| ≥ 1440 | Full layout; header counts all visible. |
| 1330–1440 | Brand sub-line hidden. |
| 1180–1330 | Header counts reduced to 2. |
| 820–1180 | Header counts hidden; inspector overlays instead of docking; grids collapse to 2 columns. |
| < 820 | Single column; use mobile app pages for field work. |

---

## 12. FRD Acceptance Criteria → Where They Are Shown

Every AC must be demonstrable in the walkthrough (PRD §4.2). Flow numbers refer to §7.

| AC | Area | Screen(s) | How it's demonstrated | Flow |
|---|---|---|---|---|
| AC-001 | ULD registration | Register ULD | Register a new ID; re-entering an active ID is blocked with a link to the record | — |
| AC-002 | Vision-based tracking | ULD 360°, Registry | Camera event updates current location with source, time, direction, confidence | F2 |
| AC-003 | Source normalisation | ULD 360° timeline | CAM and RFID/BLE events in one timeline, same columns (needs A5) | — |
| AC-004 | Mobile fallback | Ramp app Move + queue | Offline move queued and synced with the original time | F11 · Flow.md M3, M10 |
| AC-005 | Flight linkage | Flights, ULD 360° | ULD linked to a canonical flight and visible from the flight | F4 |
| AC-006 | Inventory reconciliation | Reconciliation | Expected vs observed with an exception for each unresolved difference | F3 |
| AC-007 | Audit | Inventory Audit | Zone audit gives expected / observed / difference | F7 |
| AC-008 | Vision damage detection | Vision Review | Damage candidate with component, severity estimate, evidence, confidence | F1 |
| AC-009 | Human confirmation | Vision Review, Inspection | Serviceability changes only after the inspector confirms | F1 |
| AC-010 | Quarantine | Inspection, Registry, Flights | Confirmed unserviceable ULD shows in quarantine stock and is locked in pickers | F1, F4 |
| AC-011 | Maintenance | Inspections, Workshop / WO | Defect creates a WO with ULD, damaged area, evidence, required action | F1 |
| AC-012 | Repair | WO detail | Diagnosis, repair, parts, labour and cost recorded | F1 |
| AC-013 | Return to service | WO detail | RTS disabled until the inspection is recorded | F8 |
| AC-014 | Alert | Alerts Centre | Missing, wrong location, unserviceable allocation and camera outage alerts present | F3, F4, F6 |
| AC-015 | Audit trail | Audit Trail, ULD 360° Audit tab | Actor, time, old value, new value, reason on critical changes | all |
| AC-016 | Dashboard | Dashboard ✅ | Live inventory by status/location + unresolved exceptions | — |
| AC-017 | Lifecycle | ULD 360° | Full lifecycle from events, with vision vs other sources filter | F10 |

**FRD scope with no AC** (shown, but no FRD pass mark): geofence (FR-026), duplicate detection alert (FR-66), transfers (FR-035), retirement (A3), RBAC (FR-80), data retention (FR-83), reports (FR-75), analytics (A4).
