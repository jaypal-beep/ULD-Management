# PRD.md — ULD Control Console

| Attribute | Value |
|---|---|
| Product | ULD Tracking, Inventory & Maintenance Management System ("ULD Control Console") |
| Source FRD | FRD-ULD-CV-001 v1.0, 03 Sep 2026, status **Draft for Review** (not yet approved). Copy: `basic_html/FRD.pdf` |
| FRD review | Detailed review done 15 Oct 2026. Findings are folded into this PRD (§8 assumptions, §9 open questions) |
| Phase | **Static HTML prototype**: UI/UX validation only. No backend, no development planning |
| Design reference | `UI Referance.html` (Apron Focus Console), see `Design.md` |

> **FR reference style.** The FRD numbers its requirements two ways: FR-ULD-001 to FR-ULD-057 use three digits, FR-ULD-60 to FR-ULD-84 use two. This doc writes them short: `FR-001` = FR-ULD-001, `FR-70` = FR-ULD-70.

---

## 1. Product Overview

The ULD Control Console is a single digital source of truth for every Unit Load Device (container or pallet) handled at an airport. For any ULD it answers: **who is it, where is it, what state is it in, who holds it, is it fit to fly, and what happened to it**, from receipt to retirement.

Its defining trait is a **computer-vision-first** design. The airport's CCTV network plus an AI engine reads the ULD ID (OCR), tracks movement between zones, works out direction, and flags visible damage. RFID / BLE / UWB / GPS and a mobile app are supplementary or fallback sources, used where cameras can't see or confidence is low. Every automatic observation carries **source, confidence and image/video evidence**. AI never changes an authoritative serviceability decision without a human confirming it (BR-005, FR-054).

The product is a module of the airport operations ecosystem. It exchanges data with the video analytics / CV platform, Cargo/WMS, AODB/TAM/APOC, Airline DCS, CPM/UCM ULD control messages, the mobile app and SSO.

### 1.1 The FRD at a glance
| Item | Count | Notes |
|---|---|---|
| Functional requirements | 56 | 52 Must, 4 Should (FR-026 Geofence, FR-027 Location confidence, FR-65 Camera outage, FR-75 Reports) |
| Business rules | 15 | BR-001 to BR-015 |
| Acceptance criteria | 17 | AC-001 to AC-017 (mapped to prototype flows in IA §12) |
| Lifecycle stages | 14 | Receipt → … → Retirement (FRD §5) |
| User roles | 12 | FRD §4, plus the prototype's Master Admin |
| Alert types | 11 | FRD §13 matrix |

### 1.2 What this prototype is
Clickable static HTML screens with realistic mock data, styled exactly like the reference console. They let stakeholders walk through every FRD workflow and settle the open points before HLD/LLD. Where the FRD is silent or contradictory, the prototype shows a clearly labelled assumption (§8) instead of guessing quietly.

## 2. Problem Statement

| # | Problem today | Consequence | FRD objective |
|---|---|---|---|
| 1 | ULD location is known only through manual scans, paper and phone calls. | Lost or "missing" ULDs, search time, costly lease/demurrage and replacement. | Latest known location via vision |
| 2 | Expected stock (from UCM/CPM messages) and physical stock are rarely reconciled in real time. | Mismatches are found days later and nobody owns them. | Real-time + daily reconciliation |
| 3 | Damage inspection depends on an inspector seeing the unit; findings are on paper. | Unserviceable ULDs get loaded (safety risk); no evidence for claims. | AI damage detection + evidence |
| 4 | Status is one overloaded field ("In Workshop / Under Repair / Unserviceable"). | Conflicting truths; wrong allocation decisions. | Separate state dimensions (§8 FRD) |
| 5 | Ownership, operator and custodian are mixed up. | Foreign ULDs loaded on the wrong airline; custody disputes at handover. | BR-015 |
| 6 | Repair work orders are disconnected from ULD records. | No SLA control; repaired units return to service without sign-off. | BR-010 |
| 7 | Nobody can see which source produced a record, or how confident it was. | Low trust in data; auditors can't rebuild a lifecycle. | Auditability incl. source |
| 8 | Camera networks exist but aren't used for ULD operations. | Sunk infrastructure; manual effort stays high. | CV-first architecture |

## 3. Target Users

### 3.1 Primary prototype user — Master Admin
The prototype is designed and demonstrated **as the Master Admin** (super administrator).

| Attribute | Master Admin |
|---|---|
| Scope | Whole platform: all airports/terminals, owners, airlines, handlers and modules |
| Access | Full (`F`) on every screen in IA §8, every action, all of Administration |
| Unique powers | Configure master data, zones, cameras, thresholds, alert rules, checklists, users, roles and menu assignment; approve overrides, waivers, write-offs and retirements; view the audit trail; override any record (always with a reason, still audited — BR-006/BR-012) |
| Context | Desktop, 1440–1920px, control room / office |
| Why primary | It's the only role that can show every screen and flow in one walkthrough. Operational roles are a filtered subset (§3.2). |

**Rules that apply even to the Master Admin:** AI can't change serviceability without a human confirmation (the Master Admin can confirm). Audit records can't be edited by anyone. Overrides always need a reason. Unserviceable ULDs still can't be allocated unless the Master Admin explicitly overrides, which raises a Critical alert anyway.

### 3.2 Operational roles (subsets of the Master Admin view)
These roles are configured *by* the Master Admin (Role Management / Menu Assignment). The prototype's **"View as role"** preview shows what each role would see.

| Persona | Role (FRD §4) | Primary context | Top jobs-to-be-done |
|---|---|---|---|
| **Ravi — ULD Controller** | ULD Control / Inventory Controller | Desktop, control room, 8–12h shift | See stock by owner/type/zone; resolve exceptions; reconcile expected vs observed; manage transfers/custody. |
| **Meera — CV Ops Analyst** | Computer Vision / AI Operations | Desktop, multi-monitor | Monitor camera health; confirm low-confidence detections; watch model drift and versions. |
| **Arjun — Cargo Supervisor** | Cargo Operations | Desktop + tablet at terminal | Gate in/out, build-up/breakdown, acceptance/dispatch. |
| **Sana — Baggage Lead** | Baggage Operations | Tablet in BMA/BBA | Baggage ULD build-up/breakdown, airside moves. |
| **Kiran — Ramp Agent** | Ramp / Airside Ops | Mobile handheld, outdoors, gloves | Receive, stage, load/unload; manual capture when cameras can't see. |
| **Farah — ULD Inspector** | ULD Inspector | Tablet/mobile + desktop review | Confirm/override AI damage; run checklists; capture evidence; set serviceability. |
| **Joseph — Workshop Lead** | Workshop / Maintenance | Desktop in workshop | Work orders, diagnosis, parts/labour/cost, release for RTS inspection. |
| **Airline Fleet Manager** | Airline / ULD Owner | Web portal | View own fleet only; approve transfers, repairs and write-offs. |
| **Duty Manager** | Supervisor / Manager | Desktop | Approve overrides, write-offs, waived discrepancies. |
| **APOC Duty Officer** | APOC / AOCC | Ops wall / desktop | ULD availability against the flight programme; critical alerts. |
| **System Admin** | System Administrator | Desktop | Master data, zones, cameras, thresholds, rules, templates, users/roles. |
| **Auditor** | Auditor | Desktop, read-only | Rebuild a lifecycle; review audit trail and overrides. |

## 4. Goals

### 4.1 Product goals (all 10 FRD §2 objectives)
1. One authoritative record per ULD (no duplicates).
2. Latest known location, operational status and custodian for every ULD, mainly via vision.
3. Track the full lifecycle: receipt, storage, build-up, security, airside, loading, unloading, breakdown, transfer, return.
4. Real-time and daily reconciled inventory by owner, type, location, status, custodian.
5. Spot missing, unaccounted, overdue, misplaced, duplicate or suspicious movements continuously.
6. Block unserviceable or quarantined ULDs from allocation.
7. Digitise damage detection: AI first, evidence, human-confirmed assessment, workshop, return to service.
8. Full auditability, including which source (vision or other) produced each event.
9. Dashboards and alerts for ULD control, cargo/baggage ops, workshop, CV operations and management.
10. CV-first, with RFID, BLE/UWB, barcode/QR, handheld and manual capture as supplementary or fallback.

### 4.2 Prototype (UX) goals
| Goal | Success measure (stakeholder walkthrough) |
|---|---|
| Validate information architecture | 10 of 12 roles find their primary screen in ≤ 2 clicks |
| Validate "AI suggests, human confirms" | Inspectors complete a confirm/override in ≤ 30 s and understand evidence and confidence |
| Validate the separated state model | Users answer "Is this ULD usable / where / who holds it / who owns it" from ULD 360° in ≤ 10 s |
| Validate reconciliation | Controller resolves a mismatch with a documented disposition end-to-end |
| Close FRD gaps | Every assumption in §8 is either signed off or changed after the walkthrough |
| Cover the acceptance criteria | Each of AC-001 to AC-017 can be demonstrated on a screen (IA §12) |
| Visual fidelity | Screens are indistinguishable in look and feel from the reference console (day + night) |
| Hand-off quality | Static pages + docs are usable as the UI spec for HLD/LLD |

### 4.3 Non-goals (prototype)
Real backend, APIs, authentication, live video, real OCR/AI, persistence beyond `localStorage` UI prefs, production performance, i18n, and **any development planning** (sprints, estimates, tech design for production).

## 5. Core Features — MVP (prototype scope)

Priority: **P0** = first clickable prototype, **P1** = second iteration. Status: ✅ built · ◐ partly · ○ planned.

| # | Feature | Key screens | FRD refs | Pri | Status |
|---|---|---|---|---|---|
| F1 | **App shell & navigation (Master Admin)**: top bar, full menu (all sections incl. Administration), breadcrumb, day/night, IST/UTC, global search by ULD ID, "Master Admin" profile with **View as role** | Shell (all) | FR-80 | P0 | ✅ |
| F2 | **Operations Dashboard** (rebuilt 15 Oct 2026): FR-70 live inventory, FR-71 distribution by area / zone / gate & apron / aircraft with location source, ownership & custody (FR-040/046), FR-72 flight sheet (aircraft level + search), reconciliation, idle ageing, maintenance pipeline + WO ageing + damage categories, one **Needs attention** list (alerts · reviews · approvals; the bottom work queue was removed) | Dashboard | FR-70–74, 60–66, BR-003/005/011 | P0 | ✅ |
| F3 | ~~Live Location Map~~: **removed from scope (15 Oct 2026)**. Location is shown as a text path (ULD 360°, Registry) and as the Dashboard distribution chart (A19) | — | FR-71 → Dashboard | — | removed |
| F4 | **ULD Registry**: searchable/filterable list; register ULD; duplicate and malformed ID validation | ULD List, Register ULD | FR-001–007, 040 | P0 | ✅ |
| F5 | **ULD 360° Detail**: identity, 5 separate state dimensions, custody chain, lifecycle strip, event timeline with source/confidence/evidence, inspections, work orders, transfers, alerts, audit | ULD Detail | FR-003, 005, 022, 027, 84, BR-015, AC-017 | P0 | ✅ |
| F6 | **Vision Review Queue**: low-confidence OCR reads, AI damage candidates, duplicate sightings, unclear direction; evidence viewer with bounding boxes; confirm / correct / reject | Review Queue | FR-027, 054, BR-005, AC-008/009 | P0 | ✅ |
| F7 | **Inspection & Damage Assessment**: trigger (manual / workflow / AI / milestone), checklist by ULD type, damage classification, within-limits decision, quarantine | Inspection | FR-050–057, AC-009/010 | P0 | ✅ |
| F8 | **Alerts & Exceptions Centre**: all 11 FRD alert types, FRD severity (Critical / High / Medium) + urgency line, response timer, acknowledge, assign, escalate, resolve with disposition, waive | Alerts | FR-60–66, §13, BR-011, AC-014 | P0 | ○ |
| F9 | **Inventory Reconciliation**: expected vs observed by zone/owner/type, discrepancy list, adjustment with reason | Reconciliation | FR-040–047, 74, BR-006, BR-011, AC-006 | P0 | ○ |
| F10 | **Maintenance / Work Orders**: board + list, WO detail (diagnosis, parts, labour, cost, owner approval), RTS gate | Workshop | FR-64, 73, BR-010, AC-011–013 | P0 | ✅ |
| F11 | **Retirement / Write-off**: request from ULD 360° or WO ("beyond economical repair"), approval, exclusion from allocation | ULD 360°, Approvals | FRD §5 stage 14, §4 Supervisor | P0 | ○ |
| F12 | **Flight View**: ULDs linked to a flight (inbound/outbound), build-up status, serviceability gate demo. A first version lives on the Dashboard (flight sheet) | Flight View | FR-033, 72, BR-013, AC-005 | P1 | ◐ |
| F13 | **Transfers & Custody**: handover between parties, camera-confirmed, LUC-style receipt, mismatch alerts | Transfers | FR-003, 035, 046 | P1 | ○ |
| F14 | **Inventory Audit**: zone audit session, camera-assisted count + mobile scans, expected/observed/difference | Audit | FR-048, AC-007 | P1 | ○ |
| F15 | **Camera & Model Health**: camera grid, uptime, per-camera accuracy, model version, drift | CV Health | FR-65, NFR vision/coverage | P1 | ○ |
| F16 | **Reports & Analytics**: report catalogue + analytics KPIs from FRD §3.1 (ageing, dwell, cycle time, loss rate, damage rate, utilisation, repair cost, vision accuracy, reconciliation); export (mock) | Reports | FR-75, §3.1 Analytics | P1 | ○ |
| F17 | **Administration (Master Admin core)**: overview, approvals, ULD types, owners, locations/zones, cameras, thresholds, alert rules, checklists, users, roles, menu assignment, integrations, data retention | Admin | FR-81, 83 | P0 | ○ |
| F18 | **Audit Trail**: read-only log, filter by entity/user/action, old → new value | Audit Log | FR-82, 84, BR-012, AC-015 | P1 | ○ |
| F19 | **Mobile app** (phone frame): scan/enter ID, move, audit mode, inspection (confirm/override AI damage), offline queue + sync | Mobile | FR-024, 025, §11, AC-004 | P1 | ○ |

## 6. Key Domain Rules the UI Must Express (FRD §7)

| Rule | What the UI does |
|---|---|
| **BR-001 One active identity** | Register form blocks a duplicate active ID and links to the existing record. |
| **BR-002 One current operational state** | ULD 360° shows exactly one value per state dimension, plus full history in the timeline. |
| **BR-003 Serviceability gate** | Unserviceable/Quarantine ULDs show a lock icon and can't be picked for allocation. |
| **BR-004 Quarantine** | Confirming a defect beyond limits moves the ULD to Quarantine and out of allocation. |
| **BR-005 AI confirmation** | AI damage shows in purple as "Suggested"; authoritative status changes only after a human confirms. |
| **BR-006 No silent corrections** | Every manual change opens a reason dialog; history is appended, never edited. |
| **BR-007 Event ordering** | Events show source time and received time; a late event gets a "Late" tag instead of disappearing. |
| **BR-008 Source precedence** | Every event shows its source (CAM / RFID / BLE / UWB / GPS / MOB / MAN / MSG); vision wins where covered. |
| **BR-009 Manual fallback** | "Record manual move" is always available to permitted roles, especially in zones with camera loss. |
| **BR-010 Maintenance closure** | The WO "Return to service" button stays disabled until the RTS inspection is recorded. |
| **BR-011 Reconciliation** | Discrepancies stay listed until resolved, waived (Supervisor) or closed with a disposition. |
| **BR-012 Audit integrity** | Audit Trail is read-only for everyone, shown with a lock and "Read-only". |
| **BR-013 Flight linkage** | Flights are picked from the flight list, never typed as free text. |
| **BR-014 Evidence** | Damage and exception records show evidence thumbnails when available. |
| **BR-015 Ownership vs location** | Location, custody and ownership are always separate fields. |
| **ULD ID format (IATA)** | `AAA 12345 XX` = 3-letter type (AKE, PMC, PAG, AKH, RKN…) + 4–5 digit serial + 2-char owner code (EK, AI, 6E). Mono, with thin spaces. |

## 7. FRD Coverage (every requirement group has a home)

| FRD section | Requirements | Prototype screens |
|---|---|---|
| 6.1 ULD Master & Registration | FR-001–007 | Registry, Register ULD, ULD 360°, Vision Review (duplicate sighting) |
| 6.2 Tracking & Location | FR-020–027 | ULD 360° (location path + timeline), Registry (location filters), Vision Review, Mobile Move, Admin Locations/Cameras (geofence = zone definition) |
| 6.3 Cargo & Baggage Tracking | FR-030–035 | Registry and ULD 360° (gate, BMA/BBA, apron events), Flights, Transfers |
| 6.4 Inventory & Accounting | FR-040–048 | Dashboard, Reconciliation, Inventory Audit, Registry |
| 6.5 Serviceability & Damage | FR-050–057 | Vision Review, Inspections, ULD 360°, Admin Checklists |
| 6.6 Alerts & Exceptions | FR-60–66 + §13 | Alerts Centre, Dashboard Needs attention, Admin Alert Rules |
| 6.7 Dashboards & Reporting | FR-70–75 | Dashboard (incl. FR-71 distribution by location), Flights, Workshop, Reconciliation, Reports |
| 6.8 Administration & Audit | FR-80–84 | Admin pages, Audit Trail, ULD 360° (lifecycle) |
| §11 Mobile | 9 capabilities | Mobile pages M1–M6 |
| §12 NFR (vision accuracy, camera uptime, latency) | — | CV Health, Admin Thresholds (shown as targets only) |
| Scope items with no FR (Maintenance lifecycle, Retirement, Analytics) | — | Workshop + WO detail, Retirement flow, Reports & Analytics, all built on §8 assumptions |

## 8. Prototype Assumptions (where the FRD is silent, broken or contradictory)

Each one is shown in the prototype as if decided, and listed here so stakeholders can confirm or change it. **None of them are FRD-approved yet.**

| # | Topic | FRD issue | Prototype assumption |
|---|---|---|---|
| A1 | **State model** | §8 table has two rows and mixes locations into "Unserviceable" | 5 separate dimensions: Serviceability · Operational · Maintenance · Location · Custody/Ownership (IA §4) |
| A2 | **Maintenance lifecycle** | In scope (§3.1) but no FR section | WO statuses: New → Diagnosed → Awaiting parts/approval → In repair → Awaiting RTS inspection → Released; owner approval above a cost threshold (IA §6.13) |
| A3 | **Retirement / write-off** | Lifecycle stage 14, no FR | Requested from ULD 360° or WO (beyond economical repair, BER), approved by Supervisor/Owner, then Retired and excluded from allocation |
| A4 | **Analytics** | In scope, no FR | Reports & Analytics page with the §3.1 KPI list |
| A5 | **Supplementary sources** | §3.1 says "future provision"; FR-023 and AC-003 need one now | RFID and BLE appear as live sources at a few zones so AC-003 can be shown |
| A6 | **Human review of low confidence** | FR-027 is Should, NFR implies Must | Treated as Must: everything below the review band goes to the Vision Review queue |
| A7 | **Confidence bands** | Not defined | ≥ 90% high (OCR auto-accepted), 70–89% review, < 70% low. AI damage always needs a human, whatever the confidence (BR-005) |
| A8 | **Default thresholds** | All "configurable" with no values | Dwell limit 48 h · Missing when not seen for its expected window, urgent after 72 h · Camera silent 5 min · Repair SLA 48 h · Repair approval above owner's cost threshold |
| A22 | **KPI norms** | FR-70 lists the KPIs but no targets | Serviceable ≥ 92% (amber), < 88% (red) · Available ≥ 20% of ground stock · Unserviceable ≤ 8% of fleet (red > 12%) · Quarantine area < 80% full · Missing 0 (amber ≥ 1, red ≥ 5) · Under maintenance: amber when any work order is past the 48 h SLA. Shifts 06:00 / 14:00 / 22:00 IST for "since shift start" |
| A9 | **Alert severity, urgency & response targets** | Severity names only; "Medium/High" for repair SLA | Severity = the FRD §13 word, fixed per type (Repair SLA: Medium, High after 2× SLA). No P-codes, no "Low". Urgency (flight < 2 h, missing > 3 days, …) is a separate note that sorts first; it never changes the severity. Response targets: Critical ack 5 / resolve 30 min · High 15 / 120 · Medium 60 / 480 (`js/priority.js`). Tasks (reviews 30–60 min, approvals 2 h, inspections by due date) have a due time, not a severity |
| A10 | **Notifications** | Channels not stated | Critical: push + sound to the recipient role and Duty Manager · High: push · Medium: in-app |
| A11 | **Duplicate vs wrong location** | §13 has overlapping alerts | "Duplicate identity" (Critical) when the same ID is in two incompatible places at once; "Wrong location" (High) for one sighting in the wrong zone. Never both for one event |
| A12 | **Alerts without an FR** | Damage detected, model drift, inbound/outbound operator, custodian mismatch exist only in §13 | All shown in Alerts Centre with §13 severity |
| A13 | **Maintenance due** | Listed in scope alerts, nowhere else | Periodic inspection due is an inspector **task** with a due date, not an alert |
| A14 | **Multi-tenancy** | Not stated | Airline/Owner role sees only its own fleet, events and evidence |
| A15 | **Evidence privacy** | Not stated | Camera stills blur people; evidence is visible only to roles with access |
| A16 | **Mobile role** | Called "fallback" only | Mobile is also the main tool for inspectors (§11 inspection mode) |
| A17 | **Expected-inventory messages** | Mentions CPM only | Expected stock from UCM, CPM, SCM, LUC, WMS and transfers (to confirm what's available) |
| A18 | **Time** | No time-zone rule | Store UTC, show IST by default with a UTC toggle; events show source time and received time. The reconciliation snapshot is the last full hour IST and the daily run 00:00 IST |
| A20 | **Dwell is a flag, not an alert** | No FRD alert for idle stock; only FR-044 ageing rules and FR-60 "return threshold" | Units idle beyond 48 h carry the *Dwell exceeded* flag and show in the Idle stock ageing panel; no dwell alerts. Zone-capacity alerts are not used (no FRD basis) |
| A23 | **Repair cost rules** | Owner approval "above the owner's cost threshold" (A8) and BER have no values | Labour ₹1,500 / h · owner approval above ₹50,000 · beyond economical repair above 70% of the unit value (container ₹1.6 L, pallet ₹0.9 L) · values to confirm with Maintenance and the owners |
| A24 | **Quarantine vs Unserviceable** | §8 mixes them | Beyond limits → Quarantine + work order (BR-004); the unit becomes Unserviceable when the workshop takes it in (diagnosis); a passed RTS inspection plus release → Serviceable · Available |
| A21 | **No flight-readiness verdict** | FR-72 asks for the ULDs of a selected flight and their status; load control is out of scope (§3.2) | The dashboard has no flight board. The flight sheet (from the Aircraft level or flight search) shows linked ULDs and ULD checks only, never "Ready / At risk" or build-up progress. A flight board with readiness rules, if wanted, belongs to Flight View (F12) and needs stakeholder rules |
| A19 | **No map view** | FR-71 "Location Map" (Must) asks for ULD distribution by terminal, zone, gate, apron and aircraft | Map view removed from scope (decision 15 Oct 2026). FR-71 is met by the Dashboard "Inventory distribution" chart (by location level) with drill-down to the ULD list; each ULD's location is a text path (Airport › Terminal › Zone › Sub-zone › Slot) |

## 9. Open Questions (carried from the FRD review)

1. Sign-off of the 5-dimension state model (A1) and its transitions (IA §4.3).
2. Maintenance FR section: WO statuses, cost approval thresholds, external MRO workshops (A2).
3. Retirement / write-off approval path and who can approve (A3).
4. Are RFID/BLE in phase 1 or future? This decides whether AC-003 can pass (A5).
5. FR-027 Should vs NFR Must for human review (A6), and the confidence bands (A7).
6. Default values for every threshold (A8) and alert SLAs (A9).
7. FR-053 allowable-damage logic: the FRD text is corrupted ("…Section Document Control (Applicable References) or May give alert").
8. IATA messages UCM / SCM / LUC as expected-inventory sources (A17).
9. Notification channels (A10).
10. Who provides cameras where coverage is missing ("or establish dedicated cameras", FR-020)?
11. Accessories (nets/straps), temperature-controlled ULDs, demurrage: in or out of MVP?
12. Data privacy and access rules for video evidence (A14, A15).
13. Confirm that FR-71 "Location Map" is accepted as a chart and list rather than a map (A19).
14. FRD editorial fixes for the author: empty table of contents, mixed FR ID formats, undefined acronyms (BMA, BBA, TAM, APOC, AOCC, CPM, GSE, GHA, ODLN, CMM, WMS), leftover draft notes in §10 and §12, "should" text on Must rows (FR-031, 032, 035).
