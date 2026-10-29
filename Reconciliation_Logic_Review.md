# Reconciliation card (Dashboard): logic review

**Date:** 22 Oct 2026
**Scope:** the *Reconciliation* card on the Dashboard (`js/pages/dashboard.js`, `renderRec`). It is compared with the Reconciliation screen (`js/pages/reconciliation.js`), Reports (`js/pages/reports.js`) and the mock data (`data/ops.js`).
**Verdict:** the arithmetic on the card is correct. The meaning behind three of the figures needs fixing, and the Reconciliation screen has one time-zone bug.

---

## 1. What the card says, in plain words

| On the card | What it means | How it is worked out |
|---|---|---|
| **Last check 18:00 IST (21 min ago)** | The record was last compared with what cameras and scans saw at the top of the hour. A full run also happens daily at 00:00. | The snapshot is the last full hour in IST. "Min ago" is the current minute. |
| **Record accuracy 98.2%** | The share of ground units with no open difference. | (units on the ground − units with any open difference) ÷ units on the ground. Here 430 ÷ 438. |
| **430 of 438 ULDs on the ground** | 438 = every unit whose recorded zone is not in flight (`zone ≠ FLT`). 430 = those with no open difference. | 438 − 8 = 430 |
| **8 open** | The number of open differences across the four kinds. | 3 + 2 + 2 + 1 |
| **Oldest 3d** | The oldest open difference of any kind. | The largest "oldest" value among the four rows. |
| **2 waived in 24 h** | Differences a supervisor accepted with a reason in the last 24 hours (BR-011). | Waivers younger than 24 h. In the data, 5 h and 19 h count; 31 h does not. |

### The four kinds

| Row | Plain meaning | Rule in the code | "Oldest" is measured as | Colour |
|---|---|---|---|---|
| **Not seen** | The record says the unit is here, but the last check didn't see it. | `recon = 'Not seen'`. This includes units past the missing rule (FR-044). | **Time since the unit was last seen** | Red, always |
| **Unexpected** | Seen here, but no message or transfer said it would be. | `recon = 'Unexpected'` | Time since the difference was raised | Amber |
| **Wrong zone** | The unit is in a zone it isn't allowed in. | `Misplaced` flag (FR-045) | Age of its *Wrong location* alert | Amber |
| **Wrong holder** | The holder doesn't match the owner or the flight. | `Custody mismatch` flag (FR-046) | Age of its *Custodian / operator mismatch* alert | Red, always |

Clicking a row opens the Reconciliation screen filtered to that kind. "Open reconciliation" opens it unfiltered.

### Checked against your screenshot

- 3 + 2 + 2 + 1 = **8 open** ✔
- 438 − 8 = **430** ✔
- 430 ÷ 438 = 0.9817 → **98.2%** ✔
- Oldest overall = max(3d, 7h, 34m, 16m) = **3d** ✔
- Waived in 24 h = **2** ✔

On a fresh session, the Dashboard and the Reconciliation screen show the same figures: 97.7%, 428 of 438, 4 · 3 · 2 · 1, oldest 5d, 2 waived. Your screenshot shows fewer because some differences were already resolved in your session.

---

## 2. Findings

| # | Finding | Impact | Severity |
|---|---|---|---|
| F1 | **"Oldest" measures two different things.** For *Not seen* it is the time since the unit was last seen. For the other three it is the time since the difference was raised. | "Oldest 3d" can mean the unit vanished 3 days ago, even if we only noticed today. The overall "oldest" then compares two unlike numbers. | Medium |
| F2 | **The data contradicts itself for missing units.** PMC 62925 AI was last seen about 4.6 days ago, but its *Missing ULD* alert is only 22 minutes old. Hourly checks would have flagged it days earlier. | The figures would not survive a demo question like "why did nobody notice for 4 days?" | Low (mock data) |
| F3 | **The two screens define "on the ground" differently.** The Dashboard excludes only in-flight units. The Reconciliation screen also excludes *Retired* units. | The numbers match today only because there are no retired units. Once one exists, the Dashboard and the Reconciliation screen show different accuracy. | Medium |
| F4 | **"Open" counts differences, but accuracy counts units.** A unit with two problems (e.g. wrong zone *and* wrong holder) adds 2 to "open" but only 1 to the units that don't match. | "8 open" and "438 − 430 = 8" agree only by coincidence. With overlaps, the card would show 9 open while 430 still match. | Low |
| F5 | **Two different colour rules.** On the Dashboard, *Not seen* and *Wrong holder* are always red. On the Reconciliation screen, a tile is red only when its oldest is over 72 h. | The same problem looks urgent on one screen and normal on the other. | Low (UX) |
| F6 | **Time-zone label bug on the Reconciliation screen.** The check time is always IST (e.g. 18:00). With **UTC** selected in the header, that screen prints "18:00 UTC", which is wrong by 5 h 30. The Dashboard always prints "IST", so it is correct but ignores the switch. | A wrong time on an audit-relevant screen. | **Medium (bug)** |
| F7 | **The wording overstates the figure.** "430 of 438 ULDs on the ground are where their record says": the 438 includes 3 units the record did *not* expect and 4 units that were *not* seen, so they may not be on the ground at all. | People read 438 as "units physically here". It is really "units in the record or seen on the ground". | Low (wording) |
| F8 | **"Since the check" reads as "after the check".** *Not seen* is described as "no camera or scan has seen it since the check". The rule means "not seen at the last check". | Small risk of misreading. | Low (wording) |
| F9 | **Waived differences count as matching.** A waived difference no longer lowers accuracy. | That's probably the intent (it was accepted with a reason), but it isn't written down anywhere. | Decision needed |

---

## 3. Recommendations

1. **One clock for "oldest" (F1).** Measure every kind from *when the difference was first raised*. Show "last seen 3d ago" as a separate detail on *Not seen* rows.
2. **Consistent missing-unit data (F2).** Set each missing alert's age from the missing rule: alert age = time since last seen − the missing threshold.
3. **One definition, shared by both screens (F3).** Put "on the ground" and "accuracy" in one shared function, used by the Dashboard, the Reconciliation screen and Reports. "On the ground" means not in flight and not retired.
4. **Label what is counted (F4).** For example: "8 differences on 8 units". Or count unique units in both places.
5. **One severity rule (F5).** Suggested: red when the oldest is over 72 h *or* the kind is *Wrong holder* (custody is a liability question). Otherwise amber. Apply it on both screens.
6. **Fix the time zone (F6).** Store the check time as a real timestamp. Format it in whichever zone the header switch shows, on both screens.
7. **Clearer wording (F7, F8):**
   - Accuracy line: "430 of 438 units checked match the record". On hover: "438 = units the record places on the ground plus units seen there unexpectedly".
   - *Not seen* description: "The record says it's here, but the last check didn't see it".
8. **Write down the waiver rule (F9).** "A waived difference is closed and no longer counts against accuracy. It stays in *Waived & closed* for audit." Confirm this with the business.

---

## 4. Questions for sign-off

1. Should accuracy count **units** (as today) or **differences**?
2. Should a waived difference stop counting against accuracy straight away, or only after a second person approves it?
3. Is *Wrong holder* always urgent (red), regardless of age?
4. Should retired units ever appear in reconciliation, for example a retired unit that is seen on the ramp?
