# FRD coverage audit — FRD-ULD-CV-001 v1.0 vs basic_html prototype (23 Oct 2026)

Scoring: FULL = 1 · PARTIAL = 0.5 · MISSING = 0 · N/A excluded from the denominator.
Evidence was checked in the code, not in the docs. Hidden menu sections (Insights, Administration) count as built because they open by URL.

## Headline
- Applicable items: 117 (122 total, 5 N/A). Full 104 · Partial 12 · Missing 1 · N/A 5.
- Score 110 / 117 = **94.0 %**. If N/A counts as 0: 110 / 122 = **90.2 %**.

| Category | Items | F | P | M | N/A | Score | % |
|---|---|---|---|---|---|---|---|
| FR §6.1 Master & Registration | 7 | 6 | 1 | 0 | 0 | 6.5 | 92.9 |
| FR §6.2 Tracking & Location | 8 | 4 | 4 | 0 | 0 | 6.0 | 75.0 |
| FR §6.3 Cargo & Baggage | 6 | 3 | 3 | 0 | 0 | 4.5 | 75.0 |
| FR §6.4 Inventory & Accounting | 9 | 8 | 1 | 0 | 0 | 8.5 | 94.4 |
| FR §6.5 Serviceability & Damage | 8 | 8 | 0 | 0 | 0 | 8.0 | 100 |
| FR §6.6 Alerts & Exceptions | 7 | 7 | 0 | 0 | 0 | 7.0 | 100 |
| FR §6.7 Dashboards & Reporting | 6 | 5 | 1 | 0 | 0 | 5.5 | 91.7 |
| FR §6.8 Administration & Audit | 5 | 4 | 1 | 0 | 0 | 4.5 | 90.0 |
| **FR total** | 56 | 45 | 11 | 0 | 0 | 50.5 | 90.2 |
| BR-001–015 | 15 | 15 | 0 | 0 | 0 | 15 | 100 |
| AC-001–017 | 17 | 16 | 1 | 0 | 0 | 16.5 | 97.1 |
| §11 Mobile (9 bullets) | 9 | 9 | 0 | 0 | 0 | 9 | 100 |
| §13 Alert matrix (11 types) | 11 | 11 | 0 | 0 | 0 | 11 | 100 |
| §12 NFR (14 categories) | 14 | 8 | 0 | 1 | 5 | 8 | 88.9 |
| **All** | 122 | 104 | 12 | 1 | 5 | 110 | 94.0 |

## Per-item table

### §6.1 ULD Master & Registration
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-001 | Unique ULD record; OCR primary, barcode/manual as supplementary sources | F | uld-register.js step 1 source tiles CAM / SCAN / MAN (with a required reason); `checks()` dup check; `u.idSource` |
| FR-ULD-002 | Type code, category, contour/base dims, compatibility attributes | P | data/master.js `typeSpec` (contour, base, height, tare, MGW); admin/uld-types.js. No compatibility attributes (aircraft/deck/position fit) |
| FR-ULD-003 | Owner/operator/custodian + custody transfer with history | F | uld-detail.js `now()` custody chain; uldactions.js `transferCustody` → transfer record + audit; transfers.js |
| FR-ULD-004 | Markings / identity evidence via camera image/OCR | F | render.js `R.still` OCR box + confidence; uld-detail.js `evidence()` |
| FR-ULD-005 | Operational status independent of location and ownership | F | uld-detail.js five tiles (Serviceability · Operational · Maintenance · Location · Custody) |
| FR-ULD-006 | Validate IDs (incl. OCR reads) vs master; flag unknown/malformed | F | vision.js "unknown" kind (`M.unknownReads`); uld-register.js ID_RE + type/owner checks; mobile.js `check(id)` |
| FR-ULD-007 | No duplicate active IDs; flag simultaneous conflicting sightings | F | uld-register.js dup card blocks Register + near-miss acknowledgement; vision.js `dup` kind; "Duplicate identity" alert blocks allocation |

### §6.2 Tracking & Location
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-020 | CV detects, OCR-reads, finds direction, makes an event with camera ID, time, confidence, evidence | F | events.js `sight()` (cam, conf, lagMin); uld-detail timeline + still; vision.js `dir` kind (entering/leaving, `R.still` dir arrow) |
| FR-ULD-021 | Airport > Terminal > Zone > Sub-zone > Position/Slot + aircraft/bay | P | data/master.js terminals → zones; flights have bay. No sub-zone or position/slot level in live pages (slots only in the unlinked map.js) |
| FR-ULD-022 | Movement event records previous loc, new loc, direction, time, source, operator/device, evidence | P | uld-detail.js `timeline()` shows time, zone, source, camera, conf, by. No previous location or direction per event, and evidence only for the latest still |
| FR-ULD-023 | Ingest CV + RFID/BLE/UWB/GPS with configurable precedence when sources disagree | P | data/ulds.js SRC CAM/MOB/RFID/MAN; admin/source-precedence.js matrix. Precedence is configuration only (Memory D68): no disagreement is resolved by it |
| FR-ULD-024 | Mobile/handheld create/confirm moves when coverage is missing or confidence is low | F | mobile.js Move; uldactions.js `manualMove`; vision.js read → "mobile scan requested" |
| FR-ULD-025 | Offline queue, sync later, keep event time and source | F | mobile.js `attempt()`/queue, `VIA` per event, "When" back-dating, `late(q)` |
| FR-ULD-026 | Configurable geofences aligned to camera zones; enter/leave events/alerts | P | admin/locations.js zones with cameras, capacity and accepted categories; Wrong-location alert. No geofence definition or enter/leave event rule |
| FR-ULD-027 | Confidence/source on every observation; human confirmation for low confidence | F | `R.src(src, conf)`; vision.js `read` kind; thresholds autoAccept / reviewFrom; "CAM ✓" tag |

### §6.3 Cargo & Baggage Operational Tracking
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-030 | Gate cameras primary for receipt/dispatch at cargo gates | P | CG-IN/CG-OUT zones with cameras, CAM sightings there, dashboard "Cargo Gate" level. No camera gate-in/gate-out (receipt/dispatch) events in any history |
| FR-ULD-031 | Location cameras primary for BMA receipt/dispatch | P | T1/T2-BMA zones with cameras + CAM sightings; Build-up events are WMS-sourced (events.js); no camera in/out events |
| FR-ULD-032 | Location cameras primary for BBA receipt/dispatch | P | Same as 031; Breakdown events are WMS-sourced |
| FR-ULD-033 | Link movement to flight, aircraft reg, bay, operation | F | data/flights.js (reg, bay); flights.js; events "Loaded on X at Bay N"; mobile Load needs a canonical flight |
| FR-ULD-034 | Apron/aircraft-bay tracking via apron cameras | F | events.js Loaded/Unloaded with CAM-APR-*; `M.apronOf(bay)` |
| FR-ULD-035 | Transfer between parties with camera confirmation of handover | F | transfers.js (`t.cam` proof, "No camera proof" tile, accept/dispute); mobile hand over / accept |

### §6.4 Inventory & Accounting
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-040 | Inventory by ID, owner, type, location, custodian, status | F | uld-list.js filters; dashboard Ownership & custody |
| FR-ULD-041 | Expected inventory from messages, transfers, transactions | F | reconciliation.js By-zone expected/observed; source cards (UCM/CPM, transfers, WMS) |
| FR-ULD-042 | Physical observations mainly from vision, plus scans and audits | F | `u.src` CAM 87 %; reconciliation camera/scan cards; audit-session |
| FR-ULD-043 | Real-time/event + scheduled daily reconciliation | F | reconciliation.js header "last check … · daily run 00:00", "Run check now", 24 h hourly trend |
| FR-ULD-044 | Flag missing per configured reconciliation/ageing rules | F | Missing flag; thresholds `missing` 72 h; dashboard idle ageing |
| FR-ULD-045 | Flag misplaced ULD | F | Misplaced flag → Wrong zone kind + Wrong location alert |
| FR-ULD-046 | Flag observation/custody/ownership inconsistency | F | Custody mismatch flag → "Wrong holder"; Custodian/operator alert |
| FR-ULD-047 | Manual adjustment needs reason, user, time, audit | F | uldactions.js `correctLocation`; reconciliation "Adjust inventory" → Approvals; `UI.reason` |
| FR-ULD-048 | Zone and airport-wide audits, camera-assisted counts, with count, identity, location, direction, time, evidence | P | audit-session.js per-zone count by scan/tick. No airport-wide audit, no camera-assisted count, no direction or evidence per count |

### §6.5 Serviceability & Damage
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-050 | Inspection started manually, by workflow, AI candidate, milestone | F | workshop.js `worklist()` kinds rts / ai / req / periodic; `raiseInspection` reasons incl. "Before allocation to a flight" |
| FR-ULD-051 | Configurable checklists by type/component + photo/video | F | admin/checklists.js; inspection.js photo; mobile.js photo + video |
| FR-ULD-052 | Classify by component, severity, defect type, impact; AI-assisted | F | vision.js comp + sev estimate; inspection.js AI-suggested ✦ prefill, type, size → within/beyond; mobile area + severity |
| FR-ULD-053 | Within limits vs removal from service by criteria | F | `WSH.within`, inspection.js within/beyond verdicts and outcome |
| FR-ULD-054 | AI damage needs role-based human confirmation | F | uldactions.js `confirmDamage` / `rejectDamage`; Damage-suspected flag keeps Serviceable; roles permissions |
| FR-ULD-055 | Unserviceable → quarantine, not allocatable | F | `ULDACT.verdict`, `quarantine()`, flights.js `swapFor` filters |
| FR-ULD-056 | Evidence, inspector, time, location, assessment history | F | WO Damage card, inspection records, events "Damage confirmed … by F. Shaikh" |
| FR-ULD-057 | Override needs authorised user, reason, audit | F | inspection.js override reason dialog; Approvals "Damage override"; audit |

### §6.6 Alerts & Exceptions
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-60 | Missing alert past configurable threshold | F | data/ops.js AL Missing ULD; thresholds `missing` |
| FR-ULD-61 | Wrong location alert via camera zones | F | Wrong location alert + fixes (alerts.js) |
| FR-ULD-62 | Critical alert on unserviceable allocation | F | seeded AL-90412; `confirmDamage` raises it when on a departure |
| FR-ULD-63 | Inventory mismatch exception | F | zone-gap alert (ops.js), "Start a zone audit" fix |
| FR-ULD-64 | Overdue repair vs SLA | F | Repair SLA breach alert; thresholds `repairSla`; Medium → High at 2× |
| FR-ULD-65 | Camera/sensor outage beyond threshold | F | outage alerts; `camSilence`; cv-health.js restore / manual capture |
| FR-ULD-66 | Duplicate detection alert | F | Duplicate identity alert → Vision Review resolve |

### §6.7 Dashboards & Reporting
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-70 | Live inventory: total, serviceable, unserviceable, in-transit, assigned, missing, under maintenance | F | inventory.js `INV.render` tiles (Under repair = unserviceable + quarantine, every one with a WO; In flight); drill-down lists |
| FR-ULD-71 | Distribution by terminal, zone, gate, apron, aircraft (Location Map) | P | dashboard.js `renderLoc` zone bars with zone-type dropdown. No map (removed D25), no aircraft level, no terminal roll-up |
| FR-ULD-72 | ULDs of a selected flight and their status | F | flights.js one-flight view; top-bar flight search |
| FR-ULD-73 | Open WOs, ageing, damage categories incl. vision, RTS pipeline | F | dashboard.js `renderMaint` (7-step flow, SLA bar, damage + "% found by cameras") |
| FR-ULD-74 | Expected vs observed + unresolved discrepancies | F | dashboard `renderRec`; reconciliation.js By zone |
| FR-ULD-75 | Configurable exportable reports CSV/XLSX/PDF | F | reports.js 10 reports with params; real CSV; XLSX/PDF/e-mail present but mocked (file generation = back-end) |

### §6.8 Administration & Audit
| ID | Requirement | Score | Evidence |
|---|---|---|---|
| FR-ULD-80 | Role/permission access control | F | data/roles.js 24 permissions; roles.js, users.js, menus.js; View as role; mobile `may()` |
| FR-ULD-81 | Configure types, owners, zones, cameras/thresholds, statuses, alert rules, inspection templates | P | All present under pages/admin/ except statuses (no status configuration screen) |
| FR-ULD-82 | Audit of all actions with user, time, old, new, reason | F | `ULDACT.audit`; audit-log.js; 360° Audit tab |
| FR-ULD-83 | Configurable retention incl. video/image evidence | F | admin/retention.js classes "Camera video", "Damage evidence images" |
| FR-ULD-84 | Reconstruct lifecycle registration → now/retirement | F | uld-detail.js timeline + 14-stage lifecycle strip |

### §7 Business rules
| ID | Rule | Score | Evidence |
|---|---|---|---|
| BR-001 | One active identity | F | register dup block |
| BR-002 | One current operational state + history | F | 360° tiles + timeline |
| BR-003 | Only serviceable/available allocatable | F | `ULDACT.verdict`; flights swap filter; mobile Move "Not allowed — unserviceable" |
| BR-004 | Confirmed defect → Quarantine, excluded | F | `confirmDamage`, inspection outcome quarantine |
| BR-005 | AI can't override serviceability by itself | F | Damage-suspected flag (D27); source-precedence serviceability = MAN first |
| BR-006 | No silent corrections; auditable adjustments | F | `UI.reason` on every change; append-only `M.audit` |
| BR-007 | Source + ingestion time; late events kept | F | timeline LATE tag / "received n min late"; mobile event time vs send time |
| BR-008 | Configurable source-priority matrix, CV default | F | admin/source-precedence.js 5 attributes, CAM first for identity/location |
| BR-009 | Manual/mobile available when automatic tracking down, role-gated | F | Record manual move; outage "manual capture"; `may('move')` |
| BR-010 | WO not closed to RTS until inspection/approval | F | `WSH.releaseLock`; disabled Release button |
| BR-011 | Discrepancies visible until resolved/waived/closed | F | reconciliation waive/close with reason; alerts Waive |
| BR-012 | Audit records unchangeable | F | audit-log.js read-only lock |
| BR-013 | Flight links reference canonical flight | F | flights from `M.flights`; mobile flight picker |
| BR-014 | Damage/exception records keep evidence refs | F | alerts.js Evidence section; WO damage evidence |
| BR-015 | Location, custody, ownership separate | F | 360° tiles + custody chain |

### §14 Acceptance criteria
| ID | Area | Score | Evidence |
|---|---|---|---|
| AC-001 | Registration once, duplicate rejected | F | uld-register.js |
| AC-002 | Camera event: OCR, source, time, location, direction, confidence; location updated | P | Seeded CAM events show source/time/zone/conf. No direction on events; no camera event updates a unit's location live (Vision Review confirm only audits) |
| AC-003 | ≥2 sources normalised into one event model | F | 360° timeline: CAM and RFID/MOB/MAN/MSG/WMS events in the same columns |
| AC-004 | Mobile move when camera down; syncs later | F | mobile.js offline queue |
| AC-005 | ULD linked to valid flight, visible from flight | F | flights.js |
| AC-006 | Expected vs observed; exception for unresolved | F | reconciliation.js |
| AC-007 | Zone audit expected/observed/difference | F | audit-session.js |
| AC-008 | Vision damage record: component, severity, evidence, confidence | F | vision.js damage item (comp, sev, conf, still) |
| AC-009 | Status updates only after inspector confirms | F | `confirmDamage` / inspection |
| AC-010 | Unserviceable excluded + shown in quarantine inventory | F | verdict; Registry Condition = Quarantine |
| AC-011 | Defect → WO with ULD, area, evidence, action | F | `WSH.create(u,{comp,what,evidence})` |
| AC-012 | Diagnosis, repair, parts, labour, cost | F | workshop.js diagnose / parts / labour / cost |
| AC-013 | No availability until RTS inspection/approval | F | `releaseLock` |
| AC-014 | Missing / wrong-location / unserviceable-allocation / camera-outage alerts | F | data/ops.js seeds all four |
| AC-015 | Actor, time, old, new, reason | F | Audit tab / audit-log.js |
| AC-016 | Live dashboard by status/location + unresolved exceptions | F | dashboard.js |
| AC-017 | Lifecycle reconstruction with vision vs other sources | F | 360° timeline source filter |

### §11 Mobile
| # | Capability | Score | Evidence |
|---|---|---|---|
| M-1 | Enterprise login + role-based access | F | mobile.js "Sign in with BOM Airport ID"; `menuFor(role)`, `may()` |
| M-2 | Barcode/QR scan + RFID/tag capture | F | Scan mode switch QR / RFID-NFC; `VIA` recorded per event |
| M-3 | Manual ID entry with validation | F | `check(id)` type / owner / shape |
| M-4 | Current status/location before submit | F | Unit card ("passport") |
| M-5 | Movement: from/to, action, time, optional evidence | F | Move route card, action tiles, When, photo |
| M-6 | Audit mode: multi-scan, expected vs observed | F | Count: Found / Not expected / Still to find |
| M-7 | Inspection: checklist, defect, comments, photo/video, decision; confirm/override AI | F | Inspect screen (photo + video, severity, outcome, AI items) |
| M-8 | Offline queue with retry + duplicate protection | F | `attempt()`, failed / Retry all, `dupe()` |
| M-9 | Sync status visible | F | status-bar pill, offline banner, queue sheet |

### §13 Alert matrix
| Alert | FRD severity | Score | Evidence |
|---|---|---|---|
| Missing ULD | High | F | PRI.TYPES p2; recipient ULD Control |
| Wrong / multiple location | High | F | p2; ULD Control / Ops |
| Unserviceable allocation | Critical | F | p1; Ops + ULD Control; Remove fix |
| Inventory mismatch | High | F | p2; Inventory Controller |
| Damage detected | High | F | p2; Inspector + Workshop; confirm → quarantine + WO |
| Repair SLA breach | Medium/High | F | p3 → p2 at 2× SLA; Workshop Manager |
| Duplicate identity | Critical | F | p1; Vision Review |
| Camera / sensor outage | Medium | F | p3; System Support / CV Ops; manual capture |
| Vision model drift | Medium | F | p3; CV Ops; cv-health retraining |
| Inbound vs outbound operator | Medium | F | p3; Airline/GHA Manager |
| Custodian / operator mismatch | Critical | F | p1; Airline/GHA Manager |

### §12 NFR
| Category | Score | Evidence / reason |
|---|---|---|
| Availability 99.9 % | N/A | hosting SLA |
| Vision detection performance (≥98 % ID, low-confidence → human) | F | cv-health.js OCR accuracy vs baseline, cameras < 98 %; Vision Review routing |
| Camera coverage uptime ≥99 % per zone + degraded-zone alerting | F | cv-health.js "target 99 %", per-camera uptime; outage alerts |
| Performance (2 s API; dashboard refresh configurable, e.g. 10 s) | M | API part not UI. dashboard.js `setInterval(paintStamp,10000)` calls an empty function; refresh is neither visible nor configurable |
| Scalability | N/A | architecture |
| Event latency ≤5 s | N/A | pipeline target |
| Offline (retain locally until sync) | F | mobile queue kept on the phone (persisted) |
| Security (RBAC, session controls, audit) | F | roles / users (lock, invite expiry, review), mobile 30-min re-confirm, sign out |
| Auditability | F | audit trail with source and reason |
| Observability (app/integration/camera health, per-camera accuracy trend) | F | integrations.js status; cv-health per-camera accuracy + trend; admin overview |
| Data quality (unknown IDs, duplicates, old events, conflicts) | F | unknown reads, dup skip/alert, LATE tag, reconciliation source cards |
| Interoperability (API-first, versioned contracts) | N/A | back-end design |
| Maintainability (config without code) | F | thresholds, checklists, cameras, zones, master data screens |
| Disaster recovery RPO/RTO | N/A | back-end design |

---

## Re-check 23 Oct (after the gap-closing changes) — supersedes the scores above for these 13 items

Method: code read + headless Chrome on http://localhost:5500 (dashboard, four ULD 360° pages, Statuses, Inventory Audit list + AU-2207, Source Precedence, Locations & Zones, Thresholds; 0 page/console errors). Fleet-wide event census via `MOCK.eventsFor` over all 620 units.

| ID | Was | Now | Evidence |
|---|---|---|---|
| FR-ULD-002 | P | F | data/master.js compat per type (deck, aircraft families `ac`, positions `M.POS`, load contours `M.LC`, handling note); admin/uld-types.js "Compatibility" section + Deck/Aircraft filters + editable chips; uld-detail.js `fits()` panel (rendered on 360°) |
| FR-ULD-021 | P | F | master.js `SUB` sub-zones (rows/belts/bays/docks/racks/stands) + `M.slotsOf`; ulds.js assigns `u.sub/u.slot` (437 grounded units); `M.locPath` → 360° "Where exactly BOM › Cargo Complex › Cargo ULD Storage › Rack A › Slot A-01"; apron stands "Stand 53 · 2"; aircraft/bay via flights; locations.js edits sub-zones and slots |
| FR-ULD-022 | P | F | events.js `trace()` sets from / to / dir on every location event and an evidence ref (`IMG-…` / `CLIP-…`) on every camera event; 360° `moved()` shows "Breakdown → Cargo Store ↘ In", CURRENT tag, ▶ evidence button; operator/device via `by` / `cam` / `rdr` |
| FR-ULD-023 | P | F | events.js `M.precede` + `M.applyPrec` resolve 8 seeded CAM-vs-RFID disagreements by the Location order; 360° shows "Tag read … Superseded — Camera wins in a covered zone" vs "Set the location"; source-precedence.js `settle()` re-applies on reorder with audit entries; `M.covered` lets tags win where no camera covers |
| FR-ULD-026 | P | F | master.js `GEO` + `M.fenceOf` (zone and sub-zone geofences, enter/leave = none/event/alert); locations.js geofence fields + "With a geofence" tab; events.js `fence()` adds Entered/Left geofence events (659/552 fleet-wide); DG-hold entry raises Wrong location AL-90406 |
| FR-ULD-030 | P | F | events.js `M.camKind`: camera "Gate in" (246) at CG-IN and "Gate out" (138) at CG-OUT with direction, camera, conf, clip; vision.js `place()` treats CG-IN/OUT reads as in/pass |
| FR-ULD-031 | P | F | camera "Make-up in" (55) / "Make-up out" (32) events at BMA with direction + clip (seen on AKE85153AI 360°) |
| FR-ULD-032 | P | F | camera "Breakdown in" (139) / "Breakdown out" (94) events at BBA with direction + clip (seen on AKE56954AI 360°) |
| FR-ULD-048 | P | F | audit-session.js "+ Airport-wide audit" (scope:'airport', AU-2212 planned / AU-2185 done); camera-assisted counting (`camCount`: cam, still ref, conf, dir, zone, time; AU-2207 "31 by camera", Pause camera counting); every count keeps how / who / when / where / direction / evidence |
| FR-ULD-71 | P | F* | dashboard.js `LOC_BY`: By terminal / area · By zone (zone-type dropdown incl. Cargo Gate, Apron Stand, BMA, BBA) · By stand / aircraft (one bar per bay with a flight + inbound on the arriving aircraft). All five FRD dimensions (terminal, zone, gate, apron, aircraft) present. *No map, by user decision: the only thing that would hold it at Partial is reading the title "Location Map" as requiring a graphical map — the description text is fully met |
| FR-ULD-81 | P | F | pages/admin/statuses.html + js/pages/statuses.js (5 dimensions, 25 values, + Add value, colours, product-rule values locked); `M.STATUS_DIMS` / `M.statuses` applied by priority.js; nav entry in Administration |
| AC-002 | P | F | Seeded camera events carry source, time, location, direction, confidence and set CURRENT; vision.js `place()`: a confirmed read becomes a camera event (from/to/dir/evidence) and moves the unit's zone, last-seen and source |
| NFR Performance | M | F | dashboard.js `RF` loop re-renders on change and paints "Updated hh:mm:ss IST · every 10 s" + Pause/Resume + LIVE badge (verified headless); interval from thresholds `dashRefresh` (5–120 s, default 10). API 2 s clause not UI-expressible |

### New totals
- Full 117 · Partial 0 · Missing 0 · N/A 5 (122 items). Score 117 / 117 = **100.0 %**; N/A counted as 0: 117 / 122 = **95.9 %**.
- If FR-ULD-71 is held to a graphical map (title reading): 116.5 / 117 = **99.6 %** (116.5 / 122 = 95.5 %).

| Category | % now |
|---|---|
| FR §6.1–6.8 (56) | 100 (99.1 with the map reading) |
| BR (15) | 100 |
| AC (17) | 100 |
| §11 Mobile (9) | 100 |
| §13 Alerts (11) | 100 |
| NFR applicable (9) | 100 |

Residual notes (not scored down): supplementary sources in the data are RFID only (BLE/UWB/GPS are configurable but not present — the FRD says "where deployed"); XLSX/PDF export remains mocked (scored Full in the first pass, unchanged).
