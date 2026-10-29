# Ramp App — User Flows

**Product:** ULD Tracking, Inventory & Maintenance (computer-vision-first)
**Screen:** `mobile/index.html` — the handheld app for ramp, cargo, baggage and inspection staff
**Source of truth:** FRD (Computer-Vision-Primary), §11 Mobile Application Requirements, plus FR-ULD-022/024/025/033/035/048/050–057, BR-006/007/009/013/014/015, AC-004/007/009/011
**Screen spec:** `UIUX_Information_Architecture.md` §6.18 · **Status:** built and tested in the prototype, 22 Oct 2026 · redesigned the same day (see §3)

---

## 1. What the app is for

The FRD makes cameras the primary way ULDs are identified and tracked. The phone is the **fallback and complementary capture path**: use it when a camera can't see the unit, when detection confidence is low, or when a person has to confirm something (FRD §11, FR-ULD-024).

For inspectors the phone is also their **main tool**: they confirm or override vision-detected damage at the unit (PRD decision A16).

Each action from the phone changes the same record the console uses. It shows in the ULD Registry, the ULD 360° view and the Audit Trail, signed with the person's short name plus "(mobile)", for example `R. Pillai (mobile)`.

### Who uses it

| Persona (PRD) | Role (FRD §4) | What they do on the phone | Tabs |
|---|---|---|---|
| Kiran — Ramp Agent | Ramp / Airside | Receive, stage, load / unload, return; hand over and accept units; count zones | Home · Scan · Count · Inspect |
| Cargo / Baggage staff | Cargo Ops · Baggage Ops | Build-up, breakdown, staging, loading; count zones | Home · Scan · Count |
| Farah — ULD Inspector | ULD Inspector | Confirm or override AI damage, run checklists, capture evidence, set serviceability | Home · Scan · Inspect |
| Workshop | Workshop / Maintenance | Return-to-service inspections | Home · Scan · Inspect |

The tabs come from the role's menu in **Menu Assignment**, and the actions come from the role's permissions in **Role Management** (BR-009: "subject to role permissions"). A person whose role can't do something sees a plain note ("Your role can't record moves — ask ULD Control") instead of a disabled button.

---

## 2. Rules every flow follows

| # | Rule | FRD |
|---|---|---|
| R1 | **See before you act.** After a scan, the unit's record (ID, type, owner, serviceability, operational state, flags, recorded location, last seen and source, holder, flight) is shown before any action is offered. | §11 "Show current known status/location before transaction submission" |
| R2 | **One queue for every action.** With signal, the action is sent at once. Without signal, it waits on the phone and is sent when the signal returns. If the server doesn't answer, the action is marked **failed** (red pill "1 failed", strip "couldn't be sent — tap to retry") and stays on the phone until **Retry** or **Retry all**. | FR-ULD-025, §11 "Offline transaction queue with retry" |
| R3 | **The event time is kept.** Every action carries the time it happened; a late send says "happened 10:09, recorded 10:24". A move can be recorded as having happened 5, 15 or 30 minutes ago. | FR-ULD-025 "preserving event timestamp", BR-007 |
| R4 | **Duplicates are sent once.** The same unit recorded in the same place within 10 minutes, a count of a unit already counted, or a handover already accepted is skipped and shown as "duplicate — already recorded". | §11 "duplicate protection", NFR Data Quality |
| R5 | **Sync status is always visible.** The status bar shows the signal and an amber "N waiting" pill; Home shows a "Not sent yet" card; tapping either opens the queue. | §11 "Synchronisation status visible to user" |
| R6 | **Source and method are recorded.** Each event is source `MOB` and says how the unit was read: barcode / QR, RFID / NFC tag, or typed ID. | FR-ULD-022, FR-ULD-025 "preserving … source", §11 |
| R7 | **Every change has a reason and an audit entry.** Reasons are picked from chips in a bottom sheet (no typing needed), with an optional note. Nothing overwrites history. | BR-006, FR-ULD-057, AC-015 |
| R8 | **Camera coverage is shown.** For the zone you're in, the app says whether cameras record moves automatically (scan only to confirm or correct) or whether every move must be recorded on the phone. | FR-ULD-024, BR-009 |
| R9 | **Location, custody and ownership stay separate.** The unit card shows where it is, who holds it, and who owns it as three separate facts. | BR-015 |
| R10 | **Built for a big airport (40,000–50,000 units).** Every count is grouped (1,526, not 1526). Badges stop at 99+. Every long list can be searched by ID and shows one page at a time (Inspect: 25 per page; counting lists: 12, then 20 more; handover check: 20). Zone pickers get a search field once there are more than 12 zones. The sending queue shows 15 per section, then "and N more". No screen ever draws thousands of rows. | NFR (performance), §11 |

---

## 3. App map

```
Sign in (SSO) ─► Where are you starting? (required)
                     │
Tab bar:   Home   ·   [Count]   ·   ( SCAN )   ·   [Inspect]   ·   Me     ← raised centre button; tabs depend on the role; Me = profile sheet
            │            │              │               │
         My work      Count a zone    Scanner        Worklist
            │                           └─ Unit card ─┬─ Move (steps)
            │                                         ├─ Hand over (steps)
            │                                         ├─ Report damage (sheet)
            └─ Do next → Handover (accept / dispute)  └─ Inspect → Inspection (checklist → decision)
Status bar: time · "N waiting" / "N failed" pill · signal ─► Queue sheet (retry · waiting · sent · duplicates)
```

**Layout rules (redesign, 22 Oct 2026)**
- **Scan is the raised centre button** of the tab bar, always one tap away. Counting has its own big **Scan next unit** button in its bottom bar.
- **Profile is "Me" in the tab bar** (initials + label): it opens the profile sheet (skin, sending queue, open the console, sign out). Headers and the Home hero carry no avatar.
- **Root screens** (Home, Count, Inspect, Scan) show the tab bar. **Inner screens** (unit card, Move, Hand over, Handover, Inspection) hide it. They show a back arrow and keep their main action in a **bottom bar** in thumb reach, with a one-line summary or the reason it's blocked.
- **One colour moment per screen:** the green Home hero, the dark scanner, or the Do next card. Everything else is flat, separated by space and headings.
- **The unit card is a "passport":** a status band, a large ID, chips, and a 2×2 facts grid (recorded in · last seen · held by · flight or read by). It carries one message (missing, unserviceable, elsewhere, handover, damage), then **More actions** as a list.
- **Forms are numbered steps** (Move, Hand over) with ticks as each step is answered.
- **Toasts** appear just above the bottom bars and never cover a button or the title.

**Back:** each tab keeps its own history. The header arrow and the phone's back button go one step back, then to Home; they never leave the app by accident.

---

## 4. Flows

### M0 · Sign in and start the shift
**Who:** everyone · **FRD:** §11 "Login using enterprise identity and role-based access"

1. Open the app and tap **Sign in with BOM Airport ID** (single sign-on; same account as the console).
2. **Where are you starting?** opens and must be answered. Pick a zone; your own area's zones are listed first.
3. Home opens with tabs for your role.

**Outcome:** signed in; every later record carries your name. "You're at" is used for sightings, moves and counts.

**Edge case:** after **30 minutes idle**, the next tap asks **Still at T2 BMA?**, with Yes or another zone, before anything is recorded.

---

### M1 · Home — what to do now
**Who:** everyone

Home answers four questions, top to bottom:
1. **Shift and place.** Shows the shift end and time left, plus the "You're at" chip. An amber "N not sent yet" card appears only when actions are waiting.
2. **Do next.** One card with the most important task and its button. Priority order:
   1. a handover waiting more than 30 minutes, or a disputed one;
   2. a count running in your zone, or an urgent inspection;
   3. inspections and flagged units in your zone;
   4. everything else.

   When nothing waits, the card says **All clear**.
3. **Quick actions** (round buttons, by role and permission): Move · Hand over · Count · Inspect · Damage. Move, Hand over and Damage scan with a purpose: the scanner says what to scan, and the scan goes straight to Move, Hand over or the damage sheet. Scanning on its own is the centre button.
4. **Your zone, Also waiting, Today you.**
   - **Your zone:** units against capacity and the units that need a look.
   - **Also waiting:** the other tasks.
   - **Today you:** counts of scans and moves, handovers, counts and inspections.

---

### M2 · Scan a unit and see it before acting
**Who:** everyone · **FRD:** §11 (scan barcode/QR, capture RFID, manual entry with validation, show status first)

1. Open **Scan** (the centre button). The camera fills the top of the screen. Choose **Barcode / QR** or **RFID / NFC** on it, and use the torch in poor light. **Tap the camera, or the centre button** (the shutter on this screen), to scan.
   - The strip along the camera's bottom edge says where you are and whether cameras record moves there.
2. Or, under *Can't scan? Type the ID*, type it. Three tiles decode it as you type: **Type** (AKE = LD3 container), **Serial** (4–5 digits), **Owner** (EK = Emirates), green when known and red when not. **Find** is enabled only for a valid ID.
3. The **unit card** opens. It shows the record first, then one main action:

| What the card finds | Main action | Why |
|---|---|---|
| Marked **Missing** | **It's here — record as found** | closes the Missing alert (FR-ULD-044) |
| Recorded in another zone | **Move it to <your zone>** | corrects the location with an audited move (FR-ULD-045) |
| Part of a handover to you | **Open handover** | custody changes only on acceptance (FR-ULD-035) |
| Where the record says | **Seen here — confirm** | a sighting (FR-ULD-042 physical inventory) |

Secondary actions: **Move…**, **Hand over…** (if you hold it), and **Inspect** (if one is waiting) or **Report damage**. A unit that's unserviceable or in quarantine shows a red "don't load or build up" warning.

**Unknown ID:** if the ID isn't in the register, a sheet offers **Report this ID**, with reasons: new unit · record may be wrong · plate damaged. The ID goes to Vision Review to be registered or corrected (NFR Data Quality: invalid IDs flagged).

---

### M3 · Record a move
**Who:** Ramp, Cargo, Baggage (permission `move`) · **FRD:** FR-ULD-022, FR-ULD-024, §11 "Movement transaction: from/to location, action, timestamp and optional evidence", AC-004

1. From the unit card, tap **Move…**, or use the quick action **Move**, which scans first.
2. **Route card** at the top: **From** (where the record says) → **To** (defaults to where you are; tap **Change** for a zone list with your area first, each zone marked cameras / no camera).
3. **What happened?** as tiles with an icon and a short explanation, by role:
   - Ramp: Receive (*arrived here*) · Stage (*ready for a flight*) · Load (*onto the aircraft*) · Unload (*off the aircraft*) · Return (*back to the owner*)
   - Cargo / Baggage: Receive · Build-up (*being filled*) · Breakdown (*emptied*) · Stage · Load · Unload
4. **Which flight?** appears only for Load (required), Build-up and Stage (if known) (see M4). Switching to an action without a flight clears the flight.
5. **Details:** When (Now · 5 · 15 · 30 min; "Recorded as 10:09" appears when earlier) and an optional photo.
6. The bottom bar reads as a sentence, "**Load** · Cargo Store → T2 BMA · EK 501 · 15 min ago", or says what's missing. Then **Send** (or **Save — send later** without signal).

**Outcome:**
- The location changes and the source becomes `MOB`.
- The audit entry records from → to as direction ("out of Cargo Store → into T2 BMA"), how the unit was read, the flight, the evidence, and the event time.
- A Missing or Wrong location alert on the unit closes.
- Breakdown sets the unit Empty and removes its flight link. Unload sets it Available.

**Blocked:** recording it where it already is (the bar says "choose where it went"). Load, Stage or Build-up of an unserviceable unit (FR-ULD-055, FR-ULD-062).

### M4 · Load or build up onto a flight
**Who:** Ramp, Cargo, Baggage · **FRD:** FR-ULD-033, BR-013 (canonical flight record, never free text), FR-ULD-046, FR-ULD-062

1. In Move, choose **Load** (flight required) or **Build-up** / **Stage** (flight if known).
2. Pick a departure from the **flight list**. It comes from the canonical flight record and shows bay and time to departure.
   - Flights the unit's owner may fly come first: its own airline and interline partners.
   - Others are marked "not <airline>'s unit".
3. If the airline has no agreement to fly that owner's units, a warning says it will raise an operator mismatch alert. The action is allowed but flagged.
4. Send.

**Outcome:**
- The unit is linked to the flight and appears in that flight's ULD list on the console Flights screen.
- The operational state becomes Loaded, Built-up or Assigned.
- A separate audit entry is written for the flight link.

---

### M5 · Hand over units
**Who:** Ramp (permission `transfer`) · **FRD:** FR-ULD-035, BR-015

1. On the card of a unit you hold (and that isn't already being handed over), tap **Hand over…**, or use the quick action **Hand over**, which scans first.
2. **Route card:** **From · you** (your organisation, where) → **To** (empty until chosen).
3. **Who receives them?** A list with full names, grouped:
   - **The owner** ("Return to owner — the airline that owns it takes it back");
   - **Ground handlers** ("Handover — another ground handler takes custody");
   - **Other airlines** ("Interline — another airline takes it over"; three shown, **Show all airlines**).
4. **Units:** the scanned unit, plus **Scan another unit**, which adds the next unit you hold in the same place. Each added unit can be removed.
5. **Check them with the receiver:** tick "We checked every unit together — serviceable, nothing missing" (required). Add an optional photo.
6. The bottom bar reads as a sentence, "**2 units** → Skyline Ground Services · Handover", then **Send for acceptance**.
7. **Sent screen:** a check mark, "Sent for acceptance · 2 units → … · TR-…", and *What happens next* in three steps:
   1. they accept, and custody moves only then;
   2. until then you still hold the units;
   3. if they dispute it, you're told why.

   Buttons: **Back to Home** · **Hand over more units**. Offline, the screen says "Saved on the phone".

**Outcome:**
- A Pending transfer appears in the console's Transfers & Custody screen, with the kind the worker saw (Return to owner / Handover / Interline).
- Custody does **not** change until the receiver accepts.
- A unit already in an open handover can't be handed over again.

---

### M6 · Accept or dispute a handover
**Who:** Ramp (permission `accept`) · **FRD:** FR-ULD-035, FR-ULD-046

1. Home → **Do next** "Accept TR-5127 from SGS", or scan a unit that's part of it.
2. **Route card:** From (sender) → To · you. Then "Sent 38 min ago by R. Menon · zone · Waiting for you".
3. **Check each unit (N of M):**
   - tap a row when you've checked that unit, or **Scan to check the next unit**, or **Tick all**;
   - a progress bar fills, and the heading turns to "✓ All checked".
4. **Accept N units** unlocks when every unit is ticked; until then the bar says "Tick each unit as you check it — or dispute if something's wrong".
   - Accept reasons: all units here and undamaged · counted and checked · damage noted on the LUC.
   - **Dispute** is always available: count short · damaged at handover · wrong unit · not at the agreed point.
5. For a disputed handover, **Settle and accept** once resolved.

**Outcome:**
- Accept: custody moves to your organisation, with one audit entry per unit.
- Dispute: the transfer becomes Disputed, the sender is told, and custody stays with the sender.

---

### M7 · Count a zone
**Who:** Ramp, Cargo, Baggage (permission `audit`) · **FRD:** FR-ULD-048, §11 "Inventory audit mode: scan multiple ULDs and show expected vs observed", AC-007

Four stages, each with one job, so someone who has never counted a zone can do it without training.

1. **Before (Count tab).** One card shows the zone (Change zone) and "26 units should be here, according to the record". Below it, *How it works* in three steps: Start counting · Scan every unit you see · Finish and send. The only button is **Start counting**.
   - If a count is already running in this zone, the card instead says **Count in progress** (pulsing dot, "6 of 26 found", who started it), with **Continue counting** and **Finish counting**.
2. **Counting (focus screen).** The tab bar is hidden so the worker stays on the task.
   - **Header:** "Counting · zone · AU-…", with **Finish** on the right.
   - **Big progress:** "**6** of 26 found", a thick bar, and "20 still to find · 1 not expected".
   - **Last-scan card:** belongs here ✓ / not expected here ⚠ ("the record says T2 Staging — leave it where it is") / already counted.
   - **Tabs:** Still to find · Found · Not expected, each with a one-line explanation.
   - **Typing:** "Can't scan the plate? Type the ID instead".
   - **One big button:** **Scan next unit**.
   - **Back pauses** the count; the count keeps running and can be continued from the Count tab or Home.
3. **Finish (full screen).**
   - The result in words: "6 of 26 found · ✓ 6 found and belong here · ⚠ 20 not scanned yet · 📍 1 not expected here".
   - The first unscanned IDs as chips, with **Look again**, which returns to Counting on *Still to find*.
   - One question, *Did you look everywhere in the zone?*, with three large answers: Yes — I looked everywhere · No — part of the zone was blocked · No — my shift is ending.
   - An optional note for the controller.
   - **Send to the controller** is enabled once answered, and the bottom bar says why it's disabled until then.
   - If everything was found, there is no question: a green "Everything the record expects here is found" and Send.
4. **Done.** A large check, "Count sent to the controller", and the result. *What happens next* in three steps:
   1. the controller checks the differences in Inventory Audit;
   2. units not found are looked for, and the stock is adjusted only with an approval;
   3. you can keep scanning.

   Buttons: **Back to Home** · **Keep scanning**.

**Outcome:**
- Each scan marks the unit counted in the session; extras are recorded as not expected.
- On send, the session records the answer, note, found and expected counts, and a log line.
- The controller sees the count live and **finishes it in the console**. Finishing reconciles the record, and missing units go to Approvals as an inventory adjustment (FR-ULD-047).
- The phone never adjusts inventory by itself.
- Count scans show their result on the card, not in a toast.

### M8 · Inspect, and confirm or override AI damage
**Who:** ULD Inspector, Workshop, Ramp where the role allows (permission `inspect`) · **FRD:** FR-ULD-050–057, §11 "Inspection mode: checklist, defect selection, comments, photo/video evidence and serviceability decision — used to confirm or override vision-detected damage", AC-009, AC-011

1. **Inspect** tab: the worklist shows **in your area** first, then elsewhere. Kinds: ✦ AI (vision flagged), Requested, Periodic, RTS.
2. Open one. For an AI item, a banner says what the cameras flagged and at what confidence:
   - mark the item with the defect to **confirm** it;
   - mark it OK to **reject** the AI.
3. Answer each checklist item OK · Defect · N/A. The checklist comes from Inspection Checklists, by container or pallet.
   - **Mark the other N as OK** answers the rest at once.
4. For a defect:
   - choose the type (Dent · Crack · Hole · Tear · Bent · Corrosion · Missing part · Illegible);
   - choose **where on the unit** (Top · Base · Front · Rear · Left side · Right side · Door · Corner);
   - choose the **severity** (Minor · Moderate · Major); this is required, and **Major always fails the item**, even when the size is within the limit;
   - enter its size in mm against the allowed limit (kept exactly as measured);
   - add a **photo** and / or **video**;
   - add a **comment** ("where exactly, how it happened").
5. The button states the outcome as answers change: **Serviceable**, **Quarantine and open a work order**, or, for RTS, **Pass** / **Fail**.
6. Pick a reason in the sheet, then **Record inspection**.

**Outcome:**
- Serviceability changes only after this human decision (FR-ULD-054, AC-009).
- A defect beyond limits:
  - quarantines the unit (FR-ULD-055);
  - removes it from its flight;
  - opens a work order with component, defect, evidence and the inspector's comments (FR-ULD-056, AC-011).
- A rejected AI detection is closed and fed back to Vision Review.
- An override always carries the person, reason and audit entry (FR-ULD-057).

---

### M9 · Report damage
**Who:** everyone · **FRD:** FR-ULD-050 (manual initiation), FR-ULD-056 (evidence)

1. On a unit card tap **Report damage**, or use the quick action **Damage**, which scans first and opens this screen directly.
2. A note at the top says the unit stays serviceable for now; an inspector decides.
3. **What's wrong?** as tiles: Dent or hole · Door or net won't close · Torn curtain or net · ID plate unreadable · Something else.
4. **Where on the unit?** (optional): Top · Base · Front · Rear · Left side · Right side · Door · Corner. These are the same areas as Inspection.
5. **Photo** (recommended: "It helps the inspector decide faster") and an optional note.
6. The bottom bar shows the report as a sentence ("Door or net won't close · door · photo"). Then **Send for inspection**.

**Outcome:** the unit is marked "Awaiting inspection", with the reason and area, and appears in inspectors' worklists. The audit entry carries the area, note and photo. A ramp report never quarantines a unit by itself.

### M10 · Work without signal
**Who:** everyone · **FRD:** FR-ULD-025, §11 (queue, retry, duplicates, visible status), NFR Offline, AC-004

1. Signal drops (in the prototype, tap the signal in the status bar). A banner says **No signal. Keep working — actions are saved on the phone**.
2. Work normally. Each action says **Saved on the phone**, and the status bar shows **N waiting**.
3. When the signal returns, the queue sends in the order things happened, or tap **Send now**.
4. If the server doesn't answer, the action is marked **failed** (red). It stays on the phone with the time it happened, and **Retry** or **Retry all** sends it again. The prototype has a "Server error" switch in the queue sheet to show this.
5. The queue sheet lists failed, then waiting items with the time each happened, then sent items. Duplicates are marked "skipped — already recorded …".

**Outcome:** events reach the record with their original time and the `MOB` source. The audit note says "happened 10:09, saved offline, sent 10:24".

---

### Big numbers — what each screen does (22 Oct 2026)

| Screen | With a busy zone (1,500+ units, 300+ inspections, 100-unit handover) |
|---|---|
| Home | Zone figures grouped (1,526 units · 474 free · capacity 2,000). "Also waiting · 313" gets a one-line breakdown (1 handover · 309 inspections · 3 units to check), shows the top 5 rows, then "See all 309 inspections". Home badge stops at 99+. |
| Inspect | Search a unit ID. Filter chips with counts (All · AI · Return to service · Requested · Periodic). "In your area" 25 at a time with "Show 25 more · N left", "Elsewhere" 8 then 25 more. "Show all" clears the filter. |
| Counting | "5 of 1,526 found · under 1%" (never "0%" once one is found; the bar shows a sliver). Each tab list gets "Find an ID in this list" when it holds more than 12, and pages of 20. |
| Accept a handover | More than 12 units switches to scan mode: a big "Scan the next unit" button, the last checked ID shown in place (no toast per unit), "Find an ID — tick it by hand", "To check" 20 at a time, "Checked · N" folded away. **Tick all** now always asks how they were checked (counted the stack · sealed load, seal checked · checked with the sender at the gate) and writes it on the handover record. When all are checked, only the green "All N units checked" note and the folded list stay. |
| Sending queue | 15 per section, then "and N more — all are kept in order". The button says how many: "Send 60 now". |
| Where are you / Where did it go | A search field over the zone list when there are more than 12 zones; rows filter as you type. |

## 5. FRD §11 traceability

| FRD §11 capability | Where in the app | Flow |
|---|---|---|
| Login using enterprise identity and role-based access | SSO sign-in; tabs from Menu Assignment; actions from Role Management | M0 |
| Scan ULD barcode/QR and capture RFID/other tags (secondary to camera identification) | Scan: Barcode / QR · RFID / NFC tag; camera coverage line; method recorded on each event | M2 |
| Manual ULD ID entry with validation | Type the ID with live checks (type, serial, owner); unknown ID → Vision Review | M2 |
| Show current known status/location before submission | Unit card before any action | M2 |
| Movement: from/to, action, timestamp, optional evidence | Move: what happened · flight · to · when · photo; direction in the audit note | M3, M4 |
| Inventory audit mode: expected vs observed | Count: Found / Not expected / Still to find | M7 |
| Inspection mode: checklist, defect, comments, photo/video, decision; confirm/override vision damage | Inspect: checklist, defect type, area, severity and size, comment, photo and video, stated outcome, AI banner | M8 |
| Offline queue with retry and duplicate protection | One queue; failed sends kept and retried (Retry / Retry all); duplicates skipped | M10 |
| Synchronisation status visible | Status-bar pill, offline banner, Home "Not sent yet", queue sheet | M10 |

**Also covered:**
- FR-ULD-024: use when coverage is unavailable; coverage is shown per zone.
- FR-ULD-033 and BR-013: canonical flight link.
- FR-ULD-035: hand over and accept.
- BR-007: event time kept.
- BR-009: permissions.
- BR-015: location, custody and ownership kept separate.

---

## 6. Open points for sign-off

1. **Tag hardware.** RFID / NFC reading is mocked. Confirm which handhelds and tag types BOM will use; FRD §11 says "where supported".
2. **How far back a move may be recorded.** The prototype allows up to 30 minutes ago. Should a longer gap need a supervisor?
3. **Video evidence limits.** Length and size per clip, and whether it uploads only on Wi-Fi.
4. **Who finishes a count.** The prototype leaves finishing to the controller in the console, so the phone never adjusts inventory. Confirm.
5. **Ramp inspections.** The default Ramp menu includes Inspect (Menu Assignment). Confirm whether ramp staff should record inspections, or only report damage.
6. **Idle re-check interval.** 30 minutes. Confirm for each shift pattern.
