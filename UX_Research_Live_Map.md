# UX Research: Live Map clarity, colour and priority

> Status: **approved and implemented** (15 Oct 2026). Lenses, colour contract, priority engine and 2D default are live in `pages/map.html` and the Dashboard. SLA minutes still need business sign-off.
> Method: an expert heuristic review of the current Live Map (2D + 3D) against Nielsen's heuristics and pre-attentive design principles, using the 12 FRD roles as lenses. It is not yet a user study; §8 is the plan for testing it with real users.

---

## 1. Why the map feels confusing

The product rests on three pillars:

| Pillar | The operator's question | FRD |
|---|---|---|
| **ULD Tracking** | *Where is every ULD, and is anything where it shouldn't be?* | §6.2–6.3 |
| **Inventory Management** | *Do I have the right stock, in the right place, in the right amount?* | §6.4 |
| **Maintenance Management** | *What can't be used, and how fast is it coming back?* | §6.5, §6.7 (FR-73) |

The current map answers all three questions **at the same time, on the same tokens, with the same colours**, so it answers none of them clearly.

### 1.1 Colour audit: what the current map is "saying"

I counted every place colour carries meaning on the current Live Map.

| Hue | Meanings it currently carries on the map |
|---|---|
| **Green** | Serviceable · Available · zone "normal" · P4 Low · **selection (accent)** · camera "online" glow (cyan-green) · and the **grass** |
| **Red / pink** | Unserviceable/Quarantine (tokens) · zone "breach" wash · P1 Critical marker · missing/misplaced outline · offline-camera hatch · quarantine fence · over-capacity |
| **Amber / orange** | **Movement flows** · P2 High marker · degraded camera · zone "watch" wash · *Unserviceable* (in Serviceability view) · dwell 3–7 d · tugs, stand lines, taxiway line |
| **Yellow** | Missing ULD · dwell 2–3 d · camera confidence < 90% |
| **Blue / cyan** | In use · In-flight · P3 Medium marker · camera field of view · terminal roof glass |
| **Purple** | AI damage suspected |
| **Grey** | In-transit · idle · empty position |

**Result:** about 6 hues carry **30+ meanings**, and several directly contradict each other:

- Amber means "something is moving" (flows) and also "High priority problem" (P2).
- Green means "selected", "fine", "available" and "low-priority problem" at the same time.
- Red on a token means "unserviceable", red on a zone means "over capacity", and a red triangle means "P1 alert". These are three different questions.
- The "Colour by" switch **changes what each colour means** (red = U/S in one view, > 7 days idle in another, manual source in a third). Users have to re-learn the legend on every switch, which is a recognition-vs-recall failure.

### 1.2 Heuristic findings

| # | Finding | Heuristic | Severity |
|---|---|---|---|
| H1 | Two colour channels at once (zone wash + token fill) encode different things; nobody reads both. | Aesthetic & minimalist design | **High** |
| H2 | "Colour by Status / Serviceability / Dwell / Source" is organised by **data field**, not by **user task**. Operators think "I'm doing inventory", not "show me the dwell field". | Match with the real world | **High** |
| H3 | Priority isn't defined: P1–P4 appear on the queue and alerts, but the map shows **status** colours, so the most important thing doesn't look the most important. There's no rule for how priority is decided, and no response time attached to it. | Visibility of system status | **High** |
| H4 | Everything is "on" by default: 190 camera cones, 16 flow arcs, alert markers and labels. Exceptions drown in the noise. | Aesthetic & minimalist design | **High** |
| H5 | Normal things are colourful. 90% of ULDs are fine, yet they're painted bright green, so the 10% that need attention don't pop out. | Pre-attentive processing | **High** |
| H6 | Status relies on colour alone (no shape or icon on tokens), so it fails for colour-vision deficiency (~8% of men). | Accessibility (WCAG 1.4.1) | Medium |
| H7 | 3D is the default. It's impressive, but for a scanning and triage task 2D is faster and has no occlusion. | Efficiency of use | Medium |
| H8 | The map, Core KPIs, queue and inspector each use different groupings, so there's no single mental model connecting them. | Consistency & standards | Medium |
| H9 | Zone labels show a raw count only; the number that matters changes with the task (free capacity, U/S count, exceptions). | Recognition over recall | Low |

---

## 2. Design principles for the map (proposed)

1. **Calm by default, loud by exception.** Normal = neutral grey. Colour is spent only on things that need a person. (Pre-attentive pop-out only works against a quiet background.)
2. **One question at a time.** The map is viewed through one **lens** at a time (Tracking · Inventory · Maintenance), and each lens uses **one** colour channel.
3. **Colours have one meaning, everywhere.** A colour never changes meaning between lenses, pages or the queue.
4. **Priority is about work, not things.** P1–P4 belong to **exceptions** (alerts/tasks), never to a ULD's status or a zone's fill.
5. **Never colour alone.** Every status also has a shape or icon; every priority also has its "P#" text.
6. **2D for work, 3D for context.** 2D is the default operating view; 3D is an optional situational view (briefings, walkthroughs, APOC wall).

---

## 3. Proposed structure: three lenses = three pillars

The "Colour by" control is replaced by a **Lens** switch: **Tracking · Inventory · Maintenance**. A lens decides:
- what the tokens' colour means (one channel only),
- what the zone label shows,
- which overlays are on,
- which exceptions are surfaced on the map and in the queue tab,
- which Core KPIs are shown, and which inspector tab opens first.

| | **Tracking lens** | **Inventory lens** | **Maintenance lens** |
|---|---|---|---|
| Question | Where is it? Is anything lost or in the wrong place? | Is stock right, and where is free capacity? | What's out of service, and is repair on time? |
| Primary users | ULD Control, Ramp, CV Ops, APOC | Inventory Controller, Cargo/Baggage Ops, Owner | Inspector, Workshop, Supervisor |
| **Token colour** | **Neutral grey for all**. Exceptions only: missing (hollow "ghost" at last-seen spot), misplaced, unconfirmed identity. | **Availability:** Available (teal) · In use (slate) · Out of service (grey + strike). | **Serviceability:** Serviceable = neutral · AI-suspected (purple) · Unserviceable (red) · Quarantine (red + lock) · In repair (blue). |
| **Zone shows** | Camera coverage gaps only (hatched where no camera sees) | **Fill = occupancy** on one sequential teal ramp (light → dark), outline amber at > 90%, red at > 100% | No fill; badge = count of U/S units |
| **Zone label** | `Cargo Store · 94 · 2 exceptions` | `Cargo Store · 94/170 · 55%` | `Workshop · 20 U/S · 1 SLA breach` |
| Overlays on | Movement flows (neutral ink), camera coverage | Expected-vs-observed badge (+3 / −4) per zone | Workshop pipeline, AI damage candidates |
| Queue tab | Missing · misplaced · duplicates · camera gaps | Mismatch · dwell breaches · capacity | Damage · quarantine · WO SLA · RTS due |
| Core KPIs | Located %, missing, misplaced, coverage % | Live inventory set (Dashboard) | U/S, quarantine, under maintenance, SLA |
| Inspector opens on | Timeline + evidence | Stock & custody | Serviceability & work order |

**Default lens per role** (the Master Admin can switch freely): ULD Control → Tracking · Inventory Controller → Inventory · Inspector/Workshop → Maintenance.

---

## 4. Colour system (the "one meaning" contract)

### 4.1 Five colour families, each with one job

| Family | Job (only this) | Never used for |
|---|---|---|
| **Neutral grey** | Normal, OK, no action needed | — |
| **P1–P4 priority** (red, amber, blue, grey-green) | **Priority of an exception** (markers, badges, queue, alert tags) | Status of a ULD, zone fills, movement |
| **Status hues** (purple = AI-suspected, red = unserviceable/quarantine, blue = in repair, teal = available) | **State of a ULD** inside its lens | Priority |
| **Sequential teal ramp** | **Quantity** (occupancy, dwell age), light → dark | Categories |
| **Accent green** | **Interaction only:** selected, focus, primary button | Any status |

Implications for the current build:
- Movement flows become **neutral ink**, not amber; they're information, not warnings.
- Camera cones become **neutral**; a coverage gap is **hatched grey** ("we can't see here"), not red. It only becomes red if it raises a P1/P2 alert.
- "Serviceable/Available" stop being bright green, so green stops competing with selection.
- Map priority is shown with a **marker + "P1" text**, never by painting tokens.

### 4.2 Accessibility pairing
| Meaning | Colour | Plus |
|---|---|---|
| Missing | none (hollow) | dashed ghost outline at last-seen position + `?` |
| Misplaced | amber outline | arrow glyph pointing to where it should be |
| Unserviceable | red | ✕ mark |
| Quarantine | red | lock icon |
| AI-suspected | purple | ✦ (sparkle = "AI") |
| In repair | blue | wrench |
| Priority | P colour | always the text "P1"…"P4" |

---

## 5. Priority model: how priority works

### 5.1 Definition
**Priority belongs to an exception** (an alert or a task), not to a ULD or a zone. A ULD can have no exception (no priority) or several (it shows the highest).

**Priority = Impact × Urgency**, with the FRD §13 severity as the starting impact.

| | **Urgency: now** (a flight, safety or customer is affected within 2 h) | **Urgency: today** (affects operations this shift) | **Urgency: later** (no operational deadline) |
|---|---|---|---|
| **Impact: critical** (safety, wrong airline, unserviceable in use) | **P1 Critical** | **P1 Critical** | **P2 High** |
| **Impact: high** (stock or asset at risk) | **P1 Critical** | **P2 High** | **P3 Medium** |
| **Impact: moderate** (data quality, efficiency) | **P2 High** | **P3 Medium** | **P4 Low** |
| **Impact: low** (housekeeping, reminders) | **P3 Medium** | **P4 Low** | **P4 Low** |

### 5.2 Base priority per exception (from FRD §13) and escalation rules

| Exception (FRD §13) | Base | Escalates when… | Becomes |
|---|---|---|---|
| Unserviceable allocation | **P1** | always | P1 |
| Duplicate identity | **P1** | — | P1 |
| Custodian / operator mismatch | **P1** | — | P1 |
| Missing ULD | **P2** | owned by another airline (lease/demurrage cost) **or** needed for a flight in < 2 h | P1 |
| Damage detected (AI) | **P2** | the ULD is assigned to a flight departing in < 2 h | P1 |
| Wrong location / misplaced | **P2** | needed for a flight in < 2 h | P1 |
| Inventory mismatch | **P2** | difference > 5% of zone **or** unresolved > 1 shift | P1 |
| Repair SLA breach | **P3** | > 2× SLA | P2 |
| Camera / sensor outage | **P3** | zone has no other coverage for > 15 min | P2 |
| Vision model drift | **P3** | accuracy < 95% | P2 |
| Inbound vs outbound operator | **P3** | outbound flight in < 2 h | P2 |
| Dwell nearing limit (≥ 36 h) | **P4** | limit breached (48 h) → P3; > 7 days → P2 | P3/P2 |
| Periodic inspection due | **P4** | overdue | P3 |
| Vision review, confidence 80–89% | **P4** | confidence < 70% → P2; 70–79% → P3 | P3/P2 |

Escalation is automatic and audited ("P3 → P2 at 14:05: SLA 2× exceeded"). A person can raise a priority but **can't lower** it below the rule without a reason (BR-006).

### 5.3 What each priority means for people (response SLA)

| Priority | Acknowledge within | Resolve within | Notification | On the map |
|---|---|---|---|---|
| **P1 Critical** | 5 min | 30 min | Push + sound to role owner and Duty Manager; escalates at 10 min if unacknowledged | Red marker with "P1"; pulses until acknowledged; zone label gets the P1 badge |
| **P2 High** | 15 min | 2 h | Push to role owner | Amber marker with "P2" |
| **P3 Medium** | 1 h | same shift | In-app queue | Blue marker with "P3" (only in its lens) |
| **P4 Low** | — (no ack) | 24 h / next shift | Daily digest | Not on the map; queue only |

**Queue order** = priority, then **time-to-breach** (whichever is closest to missing its SLA), not just age. Each card shows "P1 Critical · 12 min to breach".

---

## 6. Other recommendations

| # | Recommendation | Fixes |
|---|---|---|
| R1 | Default view **2D**; 3D stays as a toggle and remembers the choice. | H7 |
| R2 | Overlays off by default except alert markers; each lens turns on what it needs. | H4 |
| R3 | **Exception pins** on tokens (small P-coloured pin with P# text), separate from the token's status colour. | H3, H6 |
| R4 | **Missing ULDs as ghosts:** a dashed hollow outline at the last-seen position with "last seen 5 d". Today they look like any other token. | H5 |
| R5 | Zone labels show the lens metric (see §3). | H9 |
| R6 | One shared definition table (lens → colour → KPI → queue tab), so map, KPIs, queue and inspector always agree. | H8 |
| R7 | A legend that only ever shows the **current lens** (max 5 items) plus the fixed P1–P4 key. | H1, H2 |
| R8 | Hover a P-marker to see "why this priority" (base rule + escalation reason). | H3 |

---

## 7. What it would look like (summary)

- **Top of the map:** `Lens: [Tracking | Inventory | Maintenance]` · `2D | 3D` · rotate · reset · expand
- **Map body:** a calm grey plan. Only exceptions and the current lens's single colour stand out. P-markers carry text.
- **Legend:** "Inventory lens: teal = available · slate = in use · grey ✕ = out of service · zone shade = how full" plus the P1–P4 key.
- **Queue:** tabs follow the lens; cards read `P1 Critical · 12 min to breach`.

---

## 8. Validation plan (lightweight usability test)

**Participants:** 5 operators (2 ULD Control, 1 Inventory Controller, 1 Inspector, 1 Workshop), 30 min each, think-aloud.

| Task | Success metric | Current baseline (to measure) |
|---|---|---|
| "Which ULD needs you first, and why?" | Correct P1 found in ≤ 10 s, can explain why | — |
| "Where is AKE 12345 EK?" (Tracking) | Found in ≤ 15 s | — |
| "Which storage area has room for 20 pallets?" (Inventory) | Correct zone in ≤ 20 s | — |
| "How many units are out of service in the workshop and is any repair late?" (Maintenance) | Correct count + late WO in ≤ 20 s | — |
| "What does red mean on this screen?" (asked on three screens) | Same answer every time | — |

**Also measure:** SUS score, and a 5-second test (show the map for 5 s and ask "what needs attention?").

**A/B:** current map vs lens prototype on the same tasks; target 30% faster and fewer errors.

---

## 9. Decisions needed

1. Approve **lenses (Tracking · Inventory · Maintenance)** replacing "Colour by".
2. Approve the **colour contract** (§4): neutral normal, P colours only for priority, accent only for selection.
3. Approve the **priority model** (§5): impact × urgency, base + escalation rules, and SLAs. The SLA minutes need business sign-off.
4. Approve **2D as the default** view.
