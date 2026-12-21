# Design.md — ULD Control Console

> Visual language for the ULD Tracking, Inventory & Maintenance static HTML prototype.
>
> **Version 2 (26 Oct 2026).** The look moves from the dark "Apron Focus Console" style to a calm, light
> SaaS style taken from the eight references in `referances/1.png`–`8.png`. Colours were measured from
> the reference pixels, not guessed. **Status colours come from reference 8** (light tinted chips).
> The font is **Manrope**.
>
> | Ref | What we take from it |
> |---|---|
> | 1–2 Monty (affiliate SaaS) | Page header, top bar, filter bar, the single **summary strip** of figures, tables, pill controls, neutral tag chips |
> | 3 MediNexus (medical CRM) | Airy white cards, soft shadow, rounded bar charts, generous spacing |
> | 4 MeetSync (activity card) | Bar chart with light full-height tracks and one highlighted bar |
> | 5 MeetSync (integrations) | Card grid rhythm: icon + title + one line + quiet footer action |
> | 6 TaskFlow | KPI card with a tinted icon tile, smooth line + light area chart, donut + legend with values, thin progress bars, "Upcoming" list rows |
> | 7 Axon (operations) | Card titles in sentence case with a small pill action on the right, status pills in lists |
> | **8 CRM leads** | **Status colours:** light tinted chips, bright status dots, the brand blue, page and card surfaces, ink and muted text |
>
> **Applied so far:** tokens and fonts (all pages), Dashboard restyle. Other pages keep their layout and pick
> up the new tokens; their component restyle follows page by page. §7 lists the components by class name;
> where a value there differs from §2–§5, **§2–§5 win**.

---

## 1. Design Principles

| # | Principle | What it means on screen |
|---|---|---|
| 1 | **Calm white cards on a soft ground** | White cards (`--panel`) float on a pale grey-blue page (`--void`), separated by **16–20px of space** and a very soft shadow. No heavy borders, no coloured card outlines. |
| 2 | **Colour is for status, and nothing else** | The page is neutral: ink, greys and white. Colour appears only where it means something: a status chip, a dot, a chart series, the one primary button. A card never gets a coloured border or fill to "look important". |
| 3 | **Hierarchy through size and weight, not decoration** | A page has one 24px title. Card titles are 15px semibold in sentence case. Labels are 12px grey in sentence case. **No uppercase letter-spaced eyebrows** except table group rows. |
| 4 | **One blue for "you can click this"** | The brand blue (`--accent`) marks the primary button, the selected tab or menu item, links and the focus ring. It is never a status colour. |
| 5 | **Evidence before assertion** (domain) | Any value produced by computer vision shows its source, confidence and evidence. AI output uses the purple **AI** status until a person confirms it. |
| 6 | **Numbers line up** | Figures use Manrope with tabular digits (`font-variant-numeric: tabular-nums`). ULD IDs, flight numbers, camera IDs and codes use the mono face so look-alike characters (O/0, I/1, B/8) stay distinct. |
| 7 | **Dense data, quiet chrome** | Tables and lists stay information-dense (13px rows); the frame around them (headers, filters, cards) is spacious and quiet. |
| 8 | **Location as a path** | Airport › Terminal › Zone › Sub-zone › Slot is a text path, used as breadcrumb and filter. No map view (removed 15 Oct 2026). |
| 9 | **Live vs. history is unmistakable** | Live data shows a small green "Live" pill with a dot; replay or historical views use the warning (orange) tint. |
| 10 | **Day first, night ready** | Day is the default skin (`:root[data-view="day"]`); Night is the base `:root`. Both must pass contrast. |
| 11 | **Accessible by default** | Text ≥ 4.5 : 1 on its background (checked for every pair in §3), 2px blue focus ring, `prefers-reduced-motion` respected, colour never the only cue (always a word or icon too). |
| 12 | **One dimension, one chip** (FRD §8, BR-015) | Serviceability, Operational, Maintenance, Location and Custody/Ownership each get their own chip or field, in that order. |
| 13 | **Blocked, not hidden** (BR-003) | An unusable choice stays visible, disabled, with a lock and the reason. |
| 14 | **Every change leaves a trace** (BR-006, BR-012) | Overrides, adjustments and waivers go through the reason dialog and end in a toast with "View audit entry". |

### 1.1 What makes it look hand-made, not generated
These are the habits that make dashboards look auto-generated. Don't use them:

| Don't | Do instead (reference) |
|---|---|
| A row of KPI tiles, each with its own coloured border or tint | **One summary card** with the figures side by side, separated by space (ref 1). Colour only on the one figure that is in breach. |
| Uppercase, letter-spaced labels on every card and figure | Sentence-case 12px grey labels (refs 1, 6, 8). |
| A coloured left rail on every card | Plain white cards. Show status with a chip or a dot inside the card (ref 8). |
| Pulsing dots, glows, gradients on buttons | Flat fills. The only gradient is the light area under a line chart (ref 6). |
| Every number in a monospace font | Manrope tabular digits for figures; mono only for IDs and codes (ref 1 uses mono only for "ID 1000151"). |
| Saturated status text (bright orange on light orange) | Light tint background + a deeper shade of the same hue for the text (§3.4). |
| Dense 1px borders around everything | Space and a soft shadow; hairlines only inside tables and lists. |
| Emoji and decorative icons | Line icons (Lucide style) only where they help recognition: menu, buttons, KPI icon tiles. |

---

## 2. Theme Tokens (`css/tokens.css`)

Names are kept from version 1 so every page picks up the new look; new names are added for the status families.

```css
:root{                                   /* NIGHT (base) */
  --void:#0E1018; --panel:#161925; --panel-2:#1E2233; --card:#1E2232; --sheet:#161925;
  --edge:#2B3145; --edge-2:#3D4560; --rule:rgba(61,69,96,.55); --track:#262B3E;
  --ink:#F4F5F9; --ink-2:#C9CCD9; --ink-3:#8E93A8;
  --accent:#6B93FF; --accent-dim:#1A2647; --accent-bg:rgba(107,147,255,.16);
  --btn-pri:#3068FC; --btn-pri-h:#4377FF; --btn-pri-a:#2558E0; --btn-pri-ink:#FFFFFF;
  --hover:rgba(255,255,255,.04); --sel:rgba(107,147,255,.14); --scrim:rgba(5,6,12,.62);
  /* status: solid (dots, bars, edges) · tint (chip background) · ink (chip text) */
  --p1:#F04452; --p2:#FF810E; --p3:#00B4F8; --ok:#7DD590; --gap:#8A7CFB; --idle:#A3A8B8; --risk:#FDBA1A;
  --ink-p1:#FF8A95; --ink-p2:#FFAE66; --ink-p3:#5CCFFA; --ink-ok:#8BDB9E; --ink-gap:#A99EFF; --ink-idle:#B3B7C6; --ink-risk:#FFD25E;
  --tint-p1:#39202C; --tint-p2:#3B2A21; --tint-p3:#123247; --tint-ok:#263736; --tint-gap:#292947; --tint-idle:#2D303D; --tint-risk:#3B3323;
  --r-panel:16px; --r-card:12px; --r-ctl:10px; --r-chip:6px;
  --sh-1:0 1px 2px rgba(0,0,0,.30), 0 8px 24px -10px rgba(0,0,0,.45);
  --sh-2:0 4px 12px rgba(0,0,0,.35), 0 24px 56px -16px rgba(0,0,0,.6);
  --sh-card:0 1px 2px rgba(0,0,0,.25);
  --f-ui:'Manrope','Segoe UI',system-ui,sans-serif;
  --f-mono:'Roboto Mono','Consolas',monospace;
}
:root[data-view="day"]{                  /* DAY (default) */
  --void:#F3F5F8; --panel:#FFFFFF; --panel-2:#FFFFFF; --card:#F4F6F9; --sheet:#FFFFFF;
  --edge:#E8EBF0; --edge-2:#D3D8E1; --rule:#EDF0F4; --track:#E9EDF2;
  --ink:#101328; --ink-2:#3D4256; --ink-3:#656A7D;
  --accent:#3068FC; --accent-dim:#EEF3FF; --accent-bg:rgba(48,104,252,.10);
  --btn-pri:#3068FC; --btn-pri-h:#2558E0; --btn-pri-a:#1F4FD1; --btn-pri-ink:#FFFFFF;
  --hover:rgba(16,19,40,.035); --sel:rgba(48,104,252,.08); --scrim:rgba(16,19,40,.32);
  --ink-p1:#C8202F; --ink-p2:#A3540C; --ink-p3:#1A7391; --ink-ok:#23773A; --ink-gap:#5A47E6; --ink-idle:#5E6378; --ink-risk:#8C6200;
  --tint-p1:#FEEEEF; --tint-p2:#FFF2E6; --tint-p3:#E6F7FD; --tint-ok:#ECF8EF; --tint-gap:#F2F0FF; --tint-idle:#F1F2F5; --tint-risk:#FFF7E1;
  --sh-1:0 1px 2px rgba(16,19,40,.04), 0 6px 20px -8px rgba(16,19,40,.08);
  --sh-2:0 4px 12px rgba(16,19,40,.06), 0 24px 48px -16px rgba(16,19,40,.16);
  --sh-card:0 1px 2px rgba(16,19,40,.04);
}
```
The solid status colours (`--p1` … `--risk`) are the same in both skins.

---

## 3. Colour Palette

Every value below was sampled from the reference images, then checked for contrast. Text pairs are all **≥ 4.5 : 1**.

### 3.1 Surfaces

| Token | Day | Night | Use | Source |
|---|---|---|---|---|
| `--void` | `#F3F5F8` | `#0E1018` | Page ground behind the cards | ref 8 page, a step deeper so white cards stand out |
| `--panel` | `#FFFFFF` | `#161925` | Cards, top bar, menus, popovers | refs 1, 6, 8 |
| `--card` | `#F4F6F9` | `#1E2232` | Wells inside a card: table header row, segmented trough, inner tiles | ref 1 table header `#F8F8FC` |
| `--track` | `#E9EDF2` | `#262B3E` | Empty part of bars, progress and chart tracks | ref 4 bar tracks |
| `--sheet` | `#FFFFFF` | `#161925` | Side drawer | — |

### 3.2 Lines

| Token | Day | Night | Use |
|---|---|---|---|
| `--edge` | `#E8EBF0` | `#2B3145` | Card hairline where one is needed, chart grid lines, dividers |
| `--edge-2` | `#D3D8E1` | `#3D4560` | **Control edges**: inputs, selects, search, segmented trough, secondary buttons (1.43 : 1 on white, 1.85 : 1 at night) |
| `--rule` | `#EDF0F4` | `rgba(61,69,96,.55)` | Table and list row separators (ref 8 `#F3F4F6`) |

### 3.3 Text

| Token | Day | Night | Use | Contrast (day on white) |
|---|---|---|---|---|
| `--ink` | `#101328` | `#F4F5F9` | Titles, figures, primary text (ref 8 name text) | 18.3 |
| `--ink-2` | `#3D4256` | `#C9CCD9` | Body text, table cells, button text | 9.9 |
| `--ink-3` | `#656A7D` | `#8E93A8` | Labels, meta, axis labels, placeholders | 5.3 (4.9 on `--void`) |

Ref 8's muted grey `#999BA9` is only 2.8 : 1, too faint for labels, so `--ink-3` is the same hue made darker.

**Visibility rule (26 Oct 2026, after "the header search background is not visible"):** a grey fill is never what defines a control. Pale greys on white measure only 1.05–1.26 : 1, so a fill-only search box or segmented trough disappears. Every input, select, search, segmented control, secondary button and top-bar control is **white with a 1px `--edge-2` edge** (or a solid colour fill). Grey fills (`--card`, `--track`) are for regions — table header rows, wells, bar tracks — not for control boundaries. Each module test runs an automated check that every visible control stands out from what is behind it by ≥ 1.3 : 1. **Exception (v2.2):** the top bar's bell and profile buttons are boxless on purpose — the icon / name is the control — so the check instead requires their ink to read at ≥ 3 : 1; they gain a tile on hover.

### 3.4 Status colours (from reference 8, light)

Each status has three values:
- **solid:** dots, chart series, bars, icon strokes.
- **tint:** the light chip background, as in ref 8.
- **ink:** the chip's text, a deeper shade of the same hue.

Ref 8's own chip text (`#EC9444` on `#FCF0E4`) is only 2.1 : 1, so the ink is deepened until it passes. The chips keep ref 8's light look but are readable.

| Status | Solid | Day tint | Day ink | Night tint | Night ink | ULD meaning | Source |
|---|---|---|---|---|---|---|---|
| **Critical** `p1` | `#F04452` | `#FEEEEF` | `#C8202F` | `#39202C` | `#FF8A95` | Unserviceable, Quarantine, Missing, Duplicate identity, custody breach, overdue | ref 1 risk red, made light in ref 8's style |
| **Warning** `p2` | `#FF810E` | `#FFF2E6` | `#A3540C` | `#3B2A21` | `#FFAE66` | Wrong location, inventory mismatch, SLA at risk, dwell near limit, awaiting inspection, replay mode | ref 8 "New" dot / "In process" chip |
| **In progress / info** `p3` | `#00B4F8` | `#E6F7FD` | `#1A7391` | `#123247` | `#5CCFFA` | Assigned, built-up, loaded, in flight, in transit, under repair (in progress), informational | ref 8 "Open deal" dot / "Recycled" chip |
| **Good** `ok` | `#7DD590` | `#ECF8EF` | `#23773A` | `#263736` | `#8BDB9E` | Serviceable, available, reconciled, released to service, camera healthy | ref 6 green |
| **AI / unknown** `gap` | `#8A7CFB` | `#F2F0FF` | `#5A47E6` | `#292947` | `#A99EFF` | Vision-detected (not confirmed), low-confidence read, unknown ID, data gap, model drift | ref 6 purple |
| **Neutral** `idle` | `#A3A8B8` | `#F1F2F5` | `#5E6378` | `#2D303D` | `#B3B7C6` | Empty, idle, retired, not started, queued | ref 8 count pill |
| **At risk** `risk` | `#FDBA1A` | `#FFF7E1` | `#8C6200` | `#3B3323` | `#FFD25E` | Charts only: "at risk / due soon" bucket between OK and warning | ref 8 "In progress" dot |

**Chip rule:** `background: var(--tint-x); color: var(--ink-x)`. No border, no dot inside the chip (ref 8). The **dot + label** form (`● Open`) is for list column headers, legends and filters (ref 8 column heads).

**Why "in progress" is cyan, not blue:** blue is the brand (§3.5). Keeping status off the brand hue means a blue thing is always clickable or selected, never a state.

### 3.5 Brand / interaction

| Token | Day | Night | Use |
|---|---|---|---|
| `--accent` | `#3068FC` | `#6B93FF` | Links, selected tab underline, active menu text, focus ring (ref 8 brand blue) |
| `--accent-dim` | `#EEF3FF` | `#1A2647` | Active menu item background, selected row, brand chip background |
| `--accent-bg` | 10% blue | 16% blue | Hover on brand-coloured controls |
| `--btn-pri` | `#3068FC` | `#3068FC` | Primary button fill, white text 4.65 : 1 |
| `--btn-pri-h` / `-a` | `#2558E0` / `#1F4FD1` | `#4377FF` / `#2558E0` | Hover / pressed |

**Colour themes** (profile menu): the old Forest / Teal / Petrol / Slate themes change `--accent` and `--btn-pri*` only. Their status-colour rules are unchanged. Blue is the new default; the old green becomes the "Forest" option.

### 3.6 Charts

| Token | Hex | Chart role |
|---|---|---|
| `--f-done` | `#7DD590` | Serviceable / available / completed |
| `--f-prog` | `#00B4F8` | Assigned / in progress / in transit |
| `--f-risk` | `#FDBA1A` | At risk / due soon |
| `--f-warn` | `#FF810E` | Warning / over limit |
| `--f-late` | `#F04452` | Unserviceable / late / missing |
| `--f-gap` | `#8A7CFB` | AI-detected / unconfirmed |
| `--f-wait` | `#A3A8B8` | Waiting / idle / in flight (away) |
| `--f-na` | `#E2E5EB` (day) · `#343A4F` (night) | No data / track |

Series order: done → prog → risk → warn → late → gap → wait. Ageing and SLA scales always run **green → yellow → orange → red**, never through grey.

---

## 4. Typography

**Fonts (Google):** Manrope 400 / 500 / 600 / 700 / 800, plus Roboto Mono 500 / 600 for IDs and codes only.
```html
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Roboto+Mono:wght@500;600&display=swap">
```
Body: `font-family:var(--f-ui); font-size:13px; line-height:1.5; font-variant-numeric:tabular-nums` (Manrope's tabular digits keep columns aligned without a mono face).

| Style | Size / weight | Colour | Case | Used for |
|---|---|---|---|---|
| Page title | 24 / 700, `-.02em` | `--ink` | Sentence | One per page ("Dashboard") — ref 1 "Master report" |
| Page sub-line | 13 / 500 | `--ink-3` | Sentence | Under the page title |
| Card title | 15 / 700, `-.01em` | `--ink` | Sentence | "Live inventory", "Idle stock ageing" — ref 6 / 7 |
| Card hint | 12.5 / 500 | `--ink-3` | Sentence | Right of or under the card title |
| Hero figure | 28–32 / 700, `-.02em` | `--ink` | — | Big numbers in summary cards — ref 1 "53,113" |
| Figure | 18–20 / 700 | `--ink` | — | Secondary figures |
| Label | 12 / 500 | `--ink-3` | Sentence | Above a figure, field labels — ref 1 "Visits" |
| Body | 13 / 500 | `--ink-2` | Sentence | Lists, table cells |
| Strong body | 13 / 600 | `--ink` | Sentence | Row titles |
| Meta | 12 / 500 | `--ink-3` | Sentence | Sub-lines, times |
| Table header | 12 / 600 | `--ink-3` | Sentence | `th` — ref 1 (not uppercase) |
| Chip | 12 / 600 | status ink | Sentence | Status chips |
| Button | 13 / 600 | — | Sentence | All buttons |
| ID / code | Mono 12.5–13 / 600 | `--ink` | As written | ULD IDs, flights, camera IDs, WO / AL numbers |

Rules:
- Nothing below 11px.
- Uppercase only for table group rows.
- Weights above 700 only for the hero figure.

---

## 5. Spacing, Radius, Elevation, Motion

**Spacing scale (8-point, with 4 for tight spots):** `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40`.

| Region | Spec | Ref |
|---|---|---|
| Page | padding `24px` (16 under 1280px), gap between cards **16** | refs 1, 6 |
| Card | radius 16, padding **20** (24 for hero cards), `--sh-1`, no border in Day; 1px `--edge` ring in Night | refs 1, 3, 6 |
| Card header | title left, actions right, 16px below it before content; actions are 32px pill buttons | ref 7 |
| Inner tile / well | radius 12, `--card`, padding 12–16 | ref 1 table header |
| Controls | height **36** (32 in card headers), radius 10, or a 999px pill for search and segmented controls | ref 1 |
| Chips | height 24, padding `0 10px`, radius 6 | ref 8 |
| List row | min-height 52, padding `12px 0`, `--rule` divider | refs 6, 8 |
| Table row | height 48, cell padding `0 12px` | ref 1 |
| Icon tile | 36 × 36, radius 10, status tint + status solid icon | ref 6 |

**Elevation:** `--sh-card` (resting inner tiles) → `--sh-1` (cards) → `--sh-2` (popovers, menus, drawers).
**Motion:** `.15s` for colour, background and shadow; `.2s ease` for drawers; chart `animationDuration:500`. No hover lift on cards, only on clickable tiles (`translateY(-1px)`). All disabled under `prefers-reduced-motion`.
**Scrollbars:** 8px, transparent track, `--edge-2` pill thumb.

---

## 6. Layout Shell

```
┌───────────────────────────────────────────────────────────────────────────────┐
│ ☰ [▤] ULD Control Console │ Home › Dashboard   [ Search ULD, flight…   / ] 🔔 │ 14:36 [IST|UTC] │ (MA) Master Admin ˅ │  ← 54px
├───────────────────────────────────────────────────────────────────────────────┤
│  Dashboard                                      [ ● Live │ Updated 14:36:03 IST every 10 s │ ❚❚ Pause ] │  ← page header
│  ┌ summary card ─────────────────────────────────────────────────────────────┐ │
│  │ Total ULD   Serviceable   Under repair   Assigned   …                      │ │
│  └───────────────────────────────────────────────────────────────────────────┘ │
│  ┌ card ──────────┐ ┌ card ──────────┐ ┌ card ──────────┐                      │  ← 16px gaps, page scrolls
└───────────────────────────────────────────────────────────────────────────────┘
```

- **Top bar — v2.2 (26 Oct 2026, after "redesign header, still I don't like it"):** one quiet bar, not a row of outlined pills.
  - 54px tall (pages size themselves to it), white, hairline bottom edge.
  - Left: burger (plain icon) · **brand mark** — a 30px `--accent` tile, radius 9, with a white three-container stack icon — then "ULD Control Console" 14/800 over "Tracking · Inventory · Maintenance" 11/500 `--ink-3` · a 26px hairline divider · breadcrumb 13/500, current page 13/700 `--ink`.
  - Right: **search is the only boxed field** — 38px, radius 10, white, 1px `--edge-2`, up to 340px wide, a small `/` key chip; focus = 1.5px brand ring + 4px `--accent-bg` halo.
  - **Bell** — a plain 38px icon button (19px icon, `--ink-2`), radius 10; hover gives the `--card` tile with an `--edge-2` edge. Count badge red, 17px, ringed in the panel colour.
  - **Clock** — a reading, not a control: time 14/700 over the date 11/500, between two hairlines, with the IST / UTC switch (white, `--edge-2` edge, radius 8, selected = `--accent-dim` + `--accent`).
  - **You** — 32px initials circle (`--accent-dim` / `--accent`), name 13/700 over scope 11/500 (`All airports`, or `Preview · <role>` when previewing), chevron. Plain until hovered; open = `--accent-dim` with a brand edge. The scope line hides under 1500px.
  - Boxless header buttons are identified by their icon or name, which must read at ≥ 3 : 1 (checked automatically, §3.2).
- **Page header** (ref 1): 20/800 title on the left (no sub-line on the Dashboard), 32px row, 12px below it; actions on the right: secondary buttons, then **one** primary button. On the Dashboard the right side is **one status bar** — white, 32px, radius 9, hairline edge, 12px text, 26px Pause button — holding: live dot with a slow ring (paused = grey, still) and "Live" in `--ink-ok` · "Updated hh:mm:ss IST" (time 700 `--ink`, flashes on each refresh) and "every 10 s" · a Pause button with a CSS-drawn ❚❚ / ▶ glyph (the button text stays "Pause" / "Resume").
- **Cards** sit on `--void` in a CSS grid with 16px gaps. Pages may scroll. The old "the page never scrolls" rule is dropped for overview pages such as the Dashboard, where it forced cramped charts.
- **Menu** (opened from the burger):
  - White, 248px wide.
  - Items are 40px with a 10px radius and 13/600 text.
  - The active item gets an `--accent-dim` background, `--accent` text and icon (ref 8 uses a solid fill; we use the light tint so the primary button stays the only solid blue).
- **"View as role" banner:** warning tint strip with `--ink-p2` text.

---

## 7. UI Components

Each component lists its class name and spec. **Version 2 note:** sizes, colours and radii here are from version 1. Where they differ from §2–§5, §2–§5 win; components are brought in line page by page (Dashboard first).

### 7.1 Navigation menu `.nav` / `.nv-i`
- **Matches the reference's actual behaviour:** the 56px burger in the top bar opens a **232px labelled menu** that slides over the console from the left (`translateX(-102%)` → `none`, `.2s ease`). It is hidden when closed and closes on outside click or Esc. (The reference CSS also has collapsed icon-rail rules, but they never show because the closed menu is off-screen.)
- Fixed under top bar, `top:54px`; bg `--panel`, right shadow `1px 0 0 var(--edge)` + `--sh-2` when open; scrolls if long (the Master Admin sees every section).
- Section label `.nv-sec`: 9.5/700 UPPER `.1em` `--ink-3`.
- Item `.nv-i`: height 40, padding `0 11px`, radius 10, gap 12, bg `--card` + inset `--edge` ring, icon 18px stroke 1.9 (Lucide-style line icons), label 12.5/500. Hover ring `--edge-2`.
- **Active** `.on`: bg `--accent-bg`, text `--accent`, inset accent ring.
- Count badge `.nb` (derived): 18px pill, mono 9.5/700 white on `--p1` (alerts/approvals) or `--gap` (vision reviews).
- Items not built yet show the reference's `.navnote` toast beside the item ("… — screen not built yet").

### 7.2 Buttons
| Variant | Class | Spec |
|---|---|---|
| Control pill | `.cbtn` | h30, pad `0 13px`, pill, 11.5/500 `--ink-2`, bg `--card`, inset `--edge` ring. Hover bg `--hover`. Pressed: bg `--accent-bg`, text `--accent` 700, inset accent ring. Icon-only `.cbtn.ic` 30×30. |
| Reset/action pill | `.rbtn` | h26, pill, 11.5/500 `--ink-3`, bg `--card`, inset ring; glyph rotates −180° on hover. |
| Action button | `.abtn` | pad `5px 10px`, radius 9, 1px `--edge-2` border, 11px `--ink-2`, centered. Hover border+text accent. **Primary** `.abtn.prim`: accent border/text, bg `--accent-dim`. |
| Destructive | `.abtn.danger` *(derived)* | Same as `.abtn`, hover border/text `--p1`. |
| Close | `.xbtn` | 28×28, radius 9, 1px `--edge-2`; hover border+icon `--p1`. |
| Back | `.sv-back` | h30 pill, chevron + label, bg `--card`, inset ring, `--ink-3`. |
| Expand | `.sv-xp` | h24 pill, 10.5/700 accent text on `--accent-bg`, inset accent ring. |
| Glass map button | `.mapfs` | h32 pill on `--badge` + blur(6px), inset ring + `--sh-card`; hover inset accent. |
| Paging arrow | `.qnav` | 32px circle, `--panel`, 1px `--edge-2`; hover fill accent, white icon. |
| Link action | `.kreset` | 700 accent, underline offset 2px. |

### 7.3 Segmented control `#zones / #filters / #qtabs` + `.zbtn / .fbtn`
- Trough: flex gap 2, pad 3, pill, bg `--card`, inset `--edge` ring.
- Segment: h26 (h22 compact), pad `0 12px`, pill, 11.5/500 `--ink-3`; hover `--hover`.
- **Selected:** bg `--panel`, `--ink`, 700, `--sh-card` (raised "sliding" look).
- Count inside segment `.n`: mono 10/500 `--ink-3`.
- Priority-coloured selected text: `.p1→--ink-p1`, `.p2→--ink-p2`, `.p3→--ink-p3`, `.p4→--ink-ok`.
- Inline level label `.zlvl` 9.5/700 UPPER; separator `.zsep` 1px `--edge-2`.
- Dropdown segment `.dd`: chevron svg 70% + `.cap` (500 `--ink-3`) + `b` value.

### 7.4 Toggle switch `.mlt .sw`
26×15 pill track `--track` with inset ring; 11px knob `--ink-3`. On: track `--accent-bg` + accent ring, knob slides 11px, `--accent`.

### 7.5 Cards
| Card | Class | Spec |
|---|---|---|
| Panel | `.panel` (derived from `.queue/.inspector`) | `--panel`, r16, `--sh-1`, header 34–40px with 12.5/700 title + 5px accent dot. |
| Section card | `.sv-card` + `.sv-ch` | `--panel`, r16, `--sh-1`; header pad `9px 13px 7px`, `h3` 11/700 UPPER `--ink-2`, right hint 10px `--ink-3`, optional `.sv-xp` expand. |
| **Queue / work card** | `.qc` | w212 (292 wide variant), bg `--card`, r11, pad `9px 11px 10px 13px`, gap 6, **4px left edge rail** `.edge` coloured by priority (`--r-p1/p2/p3/ok`, default `--idle`). Line 1: mono 13/700 ID + right-aligned mono 13/700 timer coloured late/warn/ok. Line 2: 10.5/600 meta. Hover lift −2px + `--sh-1`; selected `0 0 0 2px var(--accent)`. Acknowledged → opacity .5. |
| Metric tile | `.ms` | bg `--card`, r11, pad `9px 11px`; `.k` 10/500 `--ink-3` label, `.t` mono 15/700 value, `.s` 9.5 sub. 2-col grid gap 8. |
| Compact metric | `.sv-ms > div` | r7, pad `6px 8px`, `--sh-card`; `.k` 9/700 UPPER, `.t` mono 14/700. |
| KPI gauge tile | `.kpi` | bg `--card`, r11, pad `8px 6px 10px`, centred; gauge 92×68; caption `.kt` 9.5 UPPER `--ink-3`; hover lift −1px; drill arrow `↗` appears top-right on hover. |
| KPI row | `.krow` | min-h 32, pad `5px 12px`, r7, `--card`; label 11 `--ink-2`, value mono 13/700. |
| Reference strip | `.ref` | Joined cells with 1px `--edge` gaps (`background:var(--edge)` trick), r11; `.k` 9.5 UPPER `.12em`, `.v` mono 15/500. |
| Alert card | `.alertcard` | `--card`, 1px `--edge-2`, **3px left border** by severity, r11, pad `11px 13px`; title 12.5/700, right mono 10 time, body 11.5 `--ink-2` (IDs in mono `b`), action row `.acts`. |
| Mini alert | `.sv-al > div` | r7, pad `7px 9px`, 3px left border, `--sh-card`. |
| Recommendation | `.rec` | dashed 1px `--edge-2`, r11, bg `--accent-bg`. Use for **AI suggestion** ("Vision suggests: Damage — Base rail, 87%"). |
| Gap / AI note | `.gapnote` | 1px `--gap` border, r11, bg `rgba(176,107,255,.09)`. Use for data gaps, low-confidence warnings. |
| Popover detail | `.sv-pop` | w286, `--panel`, 1px `--edge-2` + 3px severity left border, r11, `dl` grid labels 10.5 `--ink-3`, values mono 11. |

### 7.6 Chips, badges, status
| Element | Class | Spec |
|---|---|---|
| Status chip | `.chip.{p1,p2,p3,ok}` | pad `3px 10px`, pill, 11/700, text = status ink, bg = 15% wash of currentColor. `.chip.ghost`: `--card`, `--ink-3`, inset ring. |
| Status pill (table) | `.sb.{completed,progress,delayed,risk,planned,gap}` | pad `0 9px`, pill, 10.5/700, line-height 19, **5px dot** in currentColor + label. |
| Severity tag | `.sev.{high,med,low}` | h18, pad `0 7px`, r7, 9.5/700 `.05em`, 16% wash. |
| Header chip | `.sv-chip` | h22, pad `0 9px`, r7, 10.5/700 `.04em`, 14% wash per status. |
| Code tag | `.st` / `.sd` | mono 10.5–11, `--ink-3`, 1px `--edge-2` or `--card` + inset ring, r7, pad `0 5px` — for ULD type code, slot, camera ID. |
| Live tag | `.sv-live` | 9.5/700 `.08em` `--ink-p1`, 6px blinking dot. |
| Ack button | `.ackb` | h20 pill 9.5/700, `--card` + inset ring. |

**ULD state chip mapping (one chip per dimension, IA §4):**
| Dimension | Value → chip |
|---|---|
| Serviceability | Serviceable→`ok` · Unserviceable→`p1` ✕ · Quarantine→`p1` + 🔒 · Condemned (BER)→`ghost` |
| Operational | Empty / Available→`ok` · Assigned / Built-up / Loaded→`p3` · In-flight / In-transit→`p3` · Retired→`ghost` |
| Maintenance | None→no chip · Awaiting inspection→`p2` · WO open→`p2` · Under repair→`p3` (wrench) · Awaiting RTS→`p2` · Released→`ok` |
| Location / Custody | Plain text (location path; Owner → Operator → Custodian chain), never coloured |
| Flags | ✦ AI damage suspected→`gap` ("suggested", never changes serviceability) · Missing / Duplicate identity / Custody mismatch→`p1` · Misplaced / Overdue return / Dwell exceeded→`p2` |

**Source tag** (`.st`, mono): `CAM-…` (camera ID) · `RFID` · `BLE` · `UWB` · `GPS` · `MOB` · `MAN` · `MSG`. A human-confirmed vision event adds a small ✓ ("CAM ✓ confirmed by F. Khan"). A late event (BR-007) adds a `--p2` outlined `LATE` tag, with the received time in the tooltip.

**Confidence chip:** mono `96%` in a `.chip`: ≥ 90 `ok`, 70–89 `p2`, < 70 `gap`. Always next to the source tag.

### 7.7 Tables `.tbl`
- `width:100%`, `border-collapse:collapse`, margin-bottom 18.
- `th`: 9.5/700 UPPER `.12em` `--ink-3`, pad `6px 8px`, bottom 1px `--edge-2`, nowrap, left-aligned.
- `td`: pad `6px 8px`, bottom 1px `--rule`, 11.5px, `vertical-align:top`.
- Row hover: `td` bg `--hover`. Selected row: `--sel`.
- `td.m`: mono 11 tabular-nums nowrap (IDs, times, counts). `td.mute`: `--ink-3`.
- Second line in a cell: `.sub` 10.5 `--ink-3`.
- Group row `tr.grp td`: pad `12px 8px 4px`, 9.5/700 UPPER `.12em` `--ink-3`, bottom `--edge-2`, no hover.
- Status column uses `.sb` pills; source column uses icon + mono label (CAM-C12 / RFID / MOB / MAN).
- Tables sit inside a panel body with internal scroll; sticky header bg `--panel`.
- **Filter bar** above tables `.pfbar`: `--card`, r12, inset ring, pad `8px 10px`, labels 10/700 UPPER; inputs/selects mono 600 12px, 1px `--edge-2`, r8, pad `5px 7px`; inline pill group `.pfp` (selected = accent fill, white text); right "Reset" link.

### 7.8 Drill-down sheet `.drill`
Right sheet over `--scrim`; header pad `12px 18px` with 16/700 title + 11px sub + `.xbtn`. **Tabs** `.tab`: pad `8px 13px`, 11/700 UPPER `.07em` `--ink-3`, 2px bottom border; selected accent text + accent underline. Body pad `16px 18px 24px`, scrolls.

### 7.9 Inspector (right panel) `.inspector`
344px, `--panel` r16 `--sh-1`. Head pad `14px 16px 12px`, bottom `--edge`: row 1 mono 16/700 ID + code tag + close `.xx` (22px); meta 11 `--ink-2`; chip row. Body: `.msgrid` 2×N metric tiles, list rows, action column `.insp-act` of `.abtn`s.

### 7.10 Hover tooltip `.tip`
w292, `--panel`, r11, `--sh-2`, pad `12px 14px 13px`; mono 16/700 title + code tag; 10.5 sub; 5-col mini metric strip (`--card` r7 cells, 9px label, mono 11.5/700 value).

### 7.11 Popover menu `.pop`
min-w 176, pad 5, `--panel`, r11, `--sh-2` + inset ring; items h30 pad `0 10px` r7 11.5 `--ink-2`, hover `--hover`, selected `--card` 700, right count mono 10.

### 7.12 ~~Map overlays (glass)~~ — not used (map view removed)
Legend `.maplegend` (w312, `--badge` + blur 8, inset ring + `--sh-1`, collapsible header h32), KPI burger `.kburger` (h32 pill glass), zone labels `.zlab` (11/700 `.18em` white on `rgba(8,16,24,.66)` r7), moving tags `.mvtag` (mono 9.5, 3px left colour border), slot badges `.badge` (mono, segment strip).

### 7.13 Progress & timeline
- **Segment strip** `.segs`: 10-col grid gap 1–2, cells 5–10px high r1–3, coloured by `--f-*` states. Use for **ULD lifecycle stage strip** (Receipt → … → Return).
- **Bar row** `.brow`: label 132 / track 8px r4 `--track` + 1px `--edge` / value mono 11 right.
- **Gantt** `.sv-gantt`: row 22px, label col 122 mono 10/700, track 16px `--track` r4; planned = outline inset `--edge-2`; actual = solid 8px bar; running = marching diagonal stripes; milestone = 8px rotated-square diamond (hollow planned / solid actual); NOW line 2px accent with glow; NOW pill mono 9.5 white on `--ink-p1`.
- **Chain** `.cpath .cn` / `.sv-cp`: step boxes (done=ok border, now=p1, next=p2) joined by mono `→` — use for **custody chain** (Owner → Operator → Handler).
- **Event log** `.sv-log`: 4-col mono 9.5 grid rows (time · source · message · tag), r5, `--card`.

### 7.14 Camera evidence
- Hero `.sv-hero`: 16:9, bg `#05090D`, r11.
- Thumbs `.sv-th`: 3-col grid gap 6, 16:9, r7, inset ring; selected inset 2px accent; overlay labels mono 8.5/700 `#E8F2FF` with text-shadow (camera ID top-left, caption bottom).
- **Bounding box (derived):** 1.5px solid status colour, r3, label tag above (mono 9.5/700, bg status colour, white text) with confidence % — accent for ULD ID OCR, `--gap` for AI damage candidate, `--p1` for confirmed damage.

### 7.15 Forms (derived from `.pfbar`)
Label 10/700 UPPER `--ink-3` above field; input h32, r9, 1px `--edge-2`, bg `--panel`, 12.5 text (mono for IDs/numbers); focus: accent border + `0 0 0 3px var(--accent-bg)`; error: `--p1` border + 10.5 `--ink-p1` helper; read-only: bg `--card`, no border. Reason-for-change textarea is **mandatory** on every override/adjustment form (BR-006).

### 7.16 Empty, loading, fallback
- Empty list `.kr-empty`: pad 14, 11.5 `--ink-3`.
- Fallback `#fallback`: centred, 14px bold title + 13 `--ink-2` text + 10.5 hint.
- Skeleton (derived): `--track` blocks r7 with 1.2s shimmer (disabled under reduced motion).

### 7.17 FRD-driven patterns (derived from reference components)
| Pattern | Built from | Spec |
|---|---|---|
| **Reason dialog** (BR-006, FR-047, FR-057) | `.drill` header + §7.15 form | Centred modal w440, r16, `--sh-2`. Title = action ("Move to quarantine"). `.ref` strip **old → new**. Reason select (required) + free text (required). Note "This change is audited". Buttons: `.abtn` Cancel · `.abtn.prim` labelled with the action (`.abtn.danger` for destructive). |
| **AI suggestion block** (BR-005) | `.rec` | "✦ Vision suggests: Dent · base rail · 84%" + evidence thumb + camera ID + model version. Actions: Confirm · Correct · Reject. Stays purple until confirmed. |
| **Locked option** (BR-003) | table row / picker item | Row at 55% opacity, 🔒 icon, `--ink-3` text; tooltip "Quarantine — not allocatable (BR-003)". Forcing it opens the reason dialog and raises a P1 alert. |
| **RTS gate** (BR-010) | `.abtn.prim` disabled | Disabled until the RTS inspection is recorded; hint below: "Needs RTS inspection by an Inspector". |
| **Approval row** | `.alertcard` | Requester · object · old → new · reason · age; Approve / Reject (reject asks for a reason). |
| **Disposition picker** (BR-011) | `.pfp` pill group | Found · Corrected · Transferred · Written off · False positive; Waive is a separate button for authorised roles. |
| **Assumption marker** (PRD §8) | `.gapnote` small | Only on Admin/config screens: "Default value — pending sign-off (PRD A8)". Never on operational screens. |
| **Evidence privacy** (PRD A15) | `.sv-hero` | People in stills shown blurred; caption "People blurred". |

---

### 7.18 Version 2 shared page layer — `css/v2.css` (26 Oct 2026)

Loaded **last on every page** (after the page stylesheet), so one rule set gives every module the Dashboard language. Page files keep only layout that is truly theirs. The rules, as checked on every page:

| Rule | What it means |
|---|---|
| **Header** | Page title 20/800 (worklist `.iov-h`, overview `#ov`, one-panel pages `.reg-main`); no text under or beside it on any page (27 Oct 2026: the Reconciliation / Camera & Model Health exceptions and the summary beside Registry, Reports, Audit Trail and Admin titles were removed); the title sits 22px from the panel top on every page. Panel / card header: 15/700 title left, controls right, 16 × 20px padding. |
| **One inset** | Header and body content start on the same 20px line inside every panel. |
| **Controls** | 34px high, `--r-ctl` 10px: dropdowns, search, buttons, every segmented switch (`.seg`, `.rtabs`, `.tabs`, incl. side sheets) — 28px tabs at 7px inside, counts as 18px badges (`--track`, selected `--accent-dim` / `--accent`). Only the primary is blue; **secondary buttons are neutral** (white, `--edge-2`, ink). |
| **Shapes** | Chips 6px radius, 22px high, tint + ink, no ring; controls 8–10px; only count badges (bell, menu) stay round. 42 pill rules migrated. |
| **Figures** | Number first, 26/800 UI font, sentence-case name with a category dot; selected tile = white + 1.5px brand edge. |
| **Cards** | `--card` well, 1px `--edge`, radius 12, 14 × 16px padding, one 8px rhythm, solid hairline before the footer, hover = white + `--edge-2` (no lift). |
| **No side stripes** | Every coloured left bar (≈ 20 places) removed; a state is a soft tint of its colour + matching 1px edge. |
| **Type** | No UPPERCASE anywhere (70 rules + 15 in the Ramp app + JS labels → sentence case). Section title 13.5/700 `--ink`; field label 12/500 `--ink-3`. Nothing under 11px (228 sizes raised). |
| **Mono** | Only IDs and codes (ULD, WO, CAM-, zone codes, flight numbers). Counts, durations, amounts, percentages, tallies, avatars → UI font with tabular digits. |
| **Separators** | Solid hairlines; no dashed rules (a dashed line means a limit / target in a chart). |
| **Charts** | §8.3 everywhere: shared tooltip card, row / column band + lift on bars, solid crosshair on lines, no resting markers, rounded stacked ends with gaps, ≥ 11.5px labels, Assigned = `--f-asg`. |

Automated per page (`shot-page.js`): UPPERCASE left · numbers in mono · text under 11px · sideways overflow · hard-to-see controls · console errors — all zero on all 31 pages, Day and Night.

## 8. Charts (ECharts 5.4.3, SVG renderer)

The reference charts (refs 3, 4, 6) share one look: no axis lines, very light grid, rounded bars, soft colours, a white tooltip card. `js/charts.js` holds the shared presets.

```js
echarts.init(el, null, { renderer: 'svg' });
function base(){ return {
  textStyle:{ fontFamily:'Manrope, sans-serif', color:cssv('--ink-2') },
  animationDuration:500,
  tooltip:{ appendToBody:true, className:'ctip-box', backgroundColor:cssv('--panel'),
            borderColor:cssv('--edge'), borderWidth:1, padding:0, transitionDuration:.18,
            extraCssText:'border-radius:14px;box-shadow:' + cssv('--sh-2'),
            textStyle:{ color:cssv('--ink'), fontSize:12.5, fontFamily:'Manrope, sans-serif' } }
};}
function axis(){ return {
  axisLine:{ show:false }, axisTick:{ show:false },
  axisLabel:{ color:cssv('--ink-3'), fontSize:11.5, fontFamily:'Manrope, sans-serif' },
  splitLine:{ lineStyle:{ color:cssv('--rule'), width:1 } }          // solid hairline grid (v2.2: dashes read as a threshold)
};}
```

| Chart | Spec | Ref |
|---|---|---|
| **Vertical bar** | `barWidth` 28–40% of the slot, `borderRadius:[8,8,0,0]` (fully rounded top). Optional light full-height track behind each bar (`showBackground:true`, `backgroundStyle:{color:--track, borderRadius:8}`). Value labels 12/600 `--ink-2` above the bar. | refs 3, 4 |
| **Horizontal bar** | `barWidth:10–12`, `borderRadius:6`; stacked → round only the outer ends (first segment left, last segment right); 2px white gaps between stacked segments (`itemStyle.borderColor:--panel, borderWidth:2`). Category labels 12.5/600 `--ink-2`, grid hidden on the category axis. | ref 6 progress bars |
| **Line / area** | `smooth:true`, line 2.5px in the series solid, area = vertical gradient from the solid at 18% to 0%. Symbols hidden except the hovered / latest point (8px, white fill, 2px solid ring). Target line dashed 1.5 `--ink-3`. | ref 6 |
| **Donut** | `radius:['62%','82%']`, `padAngle:2`, `itemStyle.borderRadius:6`, centre label = total (24/700) + caption (12 `--ink-3`). Legend on the right as rows: dot · label · value · share. | ref 6 |
| **Limit / zone band** | `markArea` filled with the status **tint** (e.g. `--tint-p2`) and a 12/600 status-ink label at the top. | — |
| **Legend** | Bottom or top-right, `icon:'circle'`, `itemWidth:8, itemHeight:8`, `itemGap:16`, text 12/500 `--ink-2`. | refs 6, 8 |
| **Mini bar (in a table cell)** | 40 × 6px track `--track`, rounded fill in the status solid, figure after it in the status ink (12/700). | ref 1 Risk column |
| Chart card body | No inner border or background: the chart sits directly on the white card. | refs 3, 6 |

Colours come only from §3.6. Charts re-read CSS variables on skin change (`Charts.rebuildAll()`) and resize with the window.

### 8.2 ULD by zone — capacity tracks (v2.2, 26 Oct 2026)

User: "I don't like this chart"; Claude researched and chose. The question the card answers is **where are the ULDs and how full is each place**, so each row is a progress-style track:

- **Track** = 100 % of the place's positions (`cap` from master data), `--track`, fully rounded, 14px. Every place has the same track length, so a 11-position gate and the 170-position cargo store read on one scale.
- **Fill** = the status stack (Under repair · Assigned · Unassigned · Missing), each segment's length = its count ÷ capacity; 1.5px panel-coloured gaps; outer ends rounded. Over capacity runs past the track.
- **Left label**: place name 12/600 `--ink-2` + count 12.5/800 `--ink`. **Right column**: % full 12/700 — `--ink-3` normally, `--ink-p2` over 90 %, `--ink-p1` over 100 % (same thresholds as the zone sheet in `map.js`).
- Value axis hidden (labels and tracks carry the scale). The **bay / aircraft level** has no capacity, so it keeps plain count bars with the axis.
- Hover card adds the occupancy meter (blue / orange / red) and an "Over 90 % full" / "Over capacity by n" warning.
- Data unchanged: every bar item keeps its count in `.n`; clicks still open the same lists. The test reads `.n` and ignores the `Capacity` track.

**Brand blue in the data (user choice):** **Assigned = brand blue** everywhere it is drawn (`--f-asg`: Day `#3068FC`, Night `#6B93FF`; fixed, so a colour theme never turns it green). The previous cyan `--f-prog` stays for "in progress" elsewhere. Palette validated (red · blue · green · orange): colour-blind separation passes (worst ΔE 11.0); the pale ref-8 green is below 3 : 1 on white, so every value is also given in labels and the hover card.

### 8.3 Hover and tooltip (v2.2, 26 Oct 2026)

Researched against the data-visualisation interaction rules (tooltips enhance and never gate; the hit target is bigger than the mark; the value is the strong element; line keys, not boxes; recessive solid grid). Applied on the Dashboard; other pages pick it up as each module is rebuilt.

| Part | Spec |
|---|---|
| **Hit target** | The whole row (horizontal bars) or column (vertical bars) under the pointer — `trigger:'axis'`. Nobody has to land on a 12px bar. |
| **Band** | `Charts.band()`: the row / column gets a soft `--accent-dim` band behind the marks. |
| **Lift** | `Charts.lift()` + `Charts.mk(…, { rows:true })`: the hovered row's marks stay at full strength, every other mark steps back to 28% (labels 45%). 160ms ease-out. Limit zones (markArea) do not fade. |
| **Tooltip card** | `Charts.tip()` → `.ctip`: white (panel) card, radius 14, 1px `--edge`, `--sh-2`. **Title 13.5/700 + total right (12/600 `--ink-3`)** · optional sub-line 11.5 · optional occupancy meter (5px track) · rows: **12×4px colour stroke**, name, **value 700 `--ink` right-aligned, tabular**, share % `--ink-3` · warnings in the `--tint-p2` well (e.g. "Over the 48 h dwell limit", "camera out — manual capture") · footer well (`--card`) saying what a click does. |
| **Hovered segment** | The tooltip row of the segment under the pointer is marked with a `--card` well and darker name, so a stacked bar tells you which part you are on. |
| **Placement** | Appended to `<body>`, so a card edge never clips it; sits 18px right of the pointer, flips left near the window edge, always ≥ 12px inside the window. |
| **Safety** | Every string in a tooltip is escaped in `Charts.tip` (names come from data). |
| **Other pages** | Tooltips not yet using `.ctip` keep a 10 × 12px padding (`.ctip-box:not(:has(.ctip))`). |

---

## 9. Iconography

Line icons, `viewBox 0 0 24 24`, `fill:none`, `stroke:currentColor`, `stroke-width 1.9–2.2`, round caps/joins (Lucide style, inline SVG). Sizes: nav 18, buttons 12–15, close 12–14. Domain icons needed: container/ULD, pallet, camera, scan, map-pin, flight, wrench, shield-check, alert-triangle, lock (quarantine), sparkle (AI), handshake (transfer), clipboard-check (inspection/audit), history.

## 10. Derived / New Values Log
Values not present in the reference, derived from existing tokens:
- `.abtn.danger` hover → `--p1`.
- Bounding-box overlay styling (§7.14).
- Form input h32/r9 (from `.cbtn` height and `--r-ctl`).
- Skeleton shimmer.
- Master Admin profile chip and "View as role" amber banner (§6).
- `--gauge-track` token (`#DDE5EC` day / `#273441` night): the reference's JS gauge-track fallback (`UI_COL`), moved into CSS.
- Search pill `.search` (h30 pill like `.cbtn`; focus = accent ring + 3px `--accent-bg`; `kbd` hint) and its results popover `.pop .sr`.
- Top-bar alert bell `.cbtn.ic` with a `.bdg` count (16px, mono 9, white on `--p1`, 2px `--panel` halo).
- Status mini rows `.mini > div` (integration health), built from the reference's `.sv-al` cards: 3px left border by status, a dot, name, detail and a right-aligned mono latency.
- Toast `.toast` (bottom-right, `--panel`, `--sh-2` + inset ring, 3px accent left border, 4 s).
- *The next four entries belong to the removed Live Map and are kept for reference only.*
- **Map field palette** `--m-*` (tokens.css), taken from the reference's 3D field palette and textures. Day: grass `#A3B772/#9CB16B` mown stripes, apron concrete `#D6DBE1`, taxiway `#A9B1BA` with a `#F0BE2C` centreline, shoulders `#C2C9D0`, white massing with a `#5FB0E6` glass roof light. Night: the navy ops-wall (`#24394F` apron, `#1C3044` taxiway, `#2B4E6E` massing, dark lawn `#33443A`).
- **Live Map plan rules:**
  - The plan is an SVG with `vector-effect:non-scaling-stroke`; building names and camera marks counter-scale (`--k`, `--ck`) so they stay the same size on screen at every zoom.
  - ULD tokens: containers are square, pallets are flat; they're coloured by the active dimension from the data-viz set.
  - Missing/misplaced tokens get a 1.5px `--p1` outline; the selected token gets a 3px accent stroke and an accent ring.
  - Zones carry a 5–35% wash (ok / p2 / p1) meaning occupancy, not-serviceable share, idle > 48 h share or camera health; edges are dashed `--edge-2`, accent on hover/selected.
  - Camera field of view: a 70° cone in `--m-glow` at 12%; amber when degraded; red hatch when offline.
  - Movement flows: curved `--p2` dashed arcs, width by moves/hour, marching dash animation, arrowhead.
  - Zone labels use the reference `.zlab`; alert markers use the reference's triangle in the severity colour with a count.
- **Map view controls (from the reference):** `.dims` **2D | 3D** switch (titles: "Orthographic plan…" / "Perspective…"), Reset view, the `.rotgrp` (⟲ · compass with red north needle · ⟳, 26px round buttons in a 32px glass pill), Expand map. The colour-by segmented control sits on a second row (`.mapctl2`) with a glass "Colour by" caption.
- **3D view palette and lighting:** the reference FIELD values. Day: sky/fog `#DDEFF7`, white massing, `#5FB0E6` roof light, warm sun. Night: `#0C1724` clear colour, navy massing. Buildings that hold ULD zones are drawn cut away (see-through walls, edge lines, glass roof band) so the stacks inside read. Selection is an accent ring plus a pulsing accent beacon.
- **ULD shapes (Live Map):**
  - 2D top views, at ~6× life size with true ratios between types:
    - LD3 (AKE/AKN): roof rectangle plus the contoured-overhang band and a door edge.
    - RKN: as LD3, plus the reefer unit.
    - AMJ: ribbed box.
    - Pallets (PMC/PAG/PLA/PGA): plate with rail; once built up, a netted load (cross netting).
  - 3D: extruded LD3 contour (1.56 m base / 2.01 m roof / 1.63 m), LD3-45 at 1.14 m, the AMJ box, pallet plates with a contoured cargo mound (the plate stays aluminium and the load carries the status colour), RKN reefer units.
  - Furniture: dollies and tugs, make-up/breakdown belts, build-up workstations, repair bays, dock doors with trucks, and a red quarantine fence. Free positions are dashed outlines.
- `console.css` (out of scope with the map; move `.inspector` / `.tip` into components.css if reused): the reference's map chrome (`.mapctl`, `.dims`, `.mapfs`, `.kburger`, `.maplegend`, `.mlt` toggles, `.side` KPI drawer, `.inspector`, `.tip`) gathered into one sheet for any map-style page, plus `.mapnote` (a glass hint pill, bottom centre) and `.evid` (16:9 evidence still with a bounding box).
- Top-bar priority order when space is short: area filter > search width > zone counts > brand sub-line > profile name > breadcrumb "Home".
- 15 Oct 2026: the bottom work-queue strip was removed from the Dashboard (it duplicated the alert list and existed for map brush-and-link). Its card style lives on in the right-hand "Needs attention" list (`.alertcard` with P1–P4 tag, SLA countdown, recipient line `→ role`) and in `.flt`. `.qc` and `js/queue.js` are kept for future single-purpose work screens.
- 16 Oct 2026 **Category chip colours** (`.sev.cat` / `.cchip` + `.c-*`, components.css): one fixed colour per category, the same on every screen. Chip = 14% tint background, text = 78% of the colour mixed with ink, 1px edge at 30%. The card's left edge uses the same category colour as its chip (alerts, tasks and Vision Review queue cards). Severity is not a colour any more: it sets the sort order (Critical first) and shows in the chip tooltip; urgency is the amber ⏱ line.
  | Category | Class | Colour | Screens |
  |---|---|---|---|
  | Unserviceable / Damage | `.c-damage` | #e03131 red | Alerts |
  | ✦ AI damage | `.c-ai` | #7c3aed purple (AI) | Vision Review |
  | Duplicate | `.c-dup` | #d6336c pink | Alerts, Vision Review |
  | Wrong location | `.c-loc` | #e8590c orange | Alerts |
  | Camera silence | `.c-cam` | #1098ad cyan | Alerts |
  | Missing | `.c-missing` | #f08c00 amber | Alerts |
  | Handler / Owner mismatch | `.c-custody` | #4263eb indigo | Alerts |
  | ID read · Review | `.c-read` / `.c-review` | #1c7ed6 blue | Vision Review, Tasks |
  | Unknown ID | `.c-unknown` | #0ca678 teal | Vision Review |
  | Direction | `.c-dir` | #66a80f lime | Vision Review |
  | Approval | `.c-approval` | #9c6644 brown | Tasks |
  | Inspection | `.c-insp` | #2f9e44 green | Tasks |
  | Return to service | `.c-rts` | #2f9e44 green | Inspections worklist |
  | Requested inspection | `.c-req` | #1c7ed6 blue | Inspections worklist |
  | Periodic check | `.c-per` | #0c8599 teal | Inspections worklist (AI damage uses `.c-ai`) |
- 16 Oct 2026 Workshop: KPI strip `.wk` (six `.kpi.kmet` tiles that filter; one row down to 1180px), board `.board` of six `.wcol` columns that scroll inside, card `.woc` (WO + age top line, ULD mono, defect, 3px SLA bar `.wbar` amber/red, tags `.wt` — ✦ Vision purple, owner approval amber, RTS passed green, beyond repair red — and the accent **Next:** line; red left rail when over SLA). Work order sheet `.drill.wide` (940px): stepper `.wsteps`, next-step box `.wnext` (accent wash, one primary button), RTS gate `.wgate` (🔒 grey when locked with the reason, green when open), cost table `.wcost` + threshold bar `.wthr` (tick at the owner threshold), history `.whist`.
- 16 Oct 2026 Inspections: worklist cards `.iqc` with tags `.itag` (RTS amber, ✦ AI purple, Requested blue, Periodic neutral), checklist rows `.ick` (Pass / Defect / N/A segmented `.ires`; green or red left rail once answered; defect line `.idef` with type, size mm, photo, live Within / Beyond), component diagram `.dmap` (`.dm-r` pass green · within amber · beyond red · sugg purple dashed · focus accent stroke), outcome buttons reuse `.dbtn` (danger outcome turns red when chosen), sign-off `.isign`.
- 21 Oct 2026 Inspections redesign (matches Vision Review): worklist header "Inspections" + purpose line, reason dropdown `#q-kinds` (All / Return to service / AI damage candidate / Requested / Periodic, with counts) replaces the group headers; cards `.iqc c-<rts|ai|req|per>` (chip + due · ID + type/owner · why · urgency · zone/WO, left edge = chip colour). Checklist panel: header `.ihd` (chip, title per reason, ID line, WO + Open ULD 360°), "Why it's here" callout `.iwhy` tinted in the reason colour, status line `.ifl` (serviceability / maintenance chips, flight, last inspected), progress bar `.iprog` (one segment per check, coloured by result), check rows `.ick.st-<state>` (state icon circle ✓ ! – ✦, left edge by result), answer buttons `.ians` 32px with icons (Pass green / Defect red / N/A grey when chosen; icon-only ≤1300px), defect sub-panel `.idef` with the shared controls and a Within / Beyond pill; footer `.if-f` (Mark the rest as Pass + keys). Outcome: question `.vq-q`, tally `.itally` (Passed · Within · Beyond · To check), radio-card outcomes `.obtn` with a Suggested pill, Defects recorded, This unit; pinned footer `.id-f` with sign-off card, Record button (red when the outcome is Quarantine / Failed) and the missing-item hint.
- 21 Oct 2026 Inspections in two steps (less on the first view): step 1 overview `#ov` — title + purpose, one primary **Start next inspection →** (names the unit), five count tiles `.itile` (To inspect + one per reason, coloured edge, overdue in red, click to filter), a card grid `.icards` of `.iqc c-<reason>` cards (chip + due · ID + type/owner · what to check · urgency · zone/WO + Inspect →; left edge = chip colour; auto-fill 270px columns, one column on phones), most urgent first. Nothing is opened until a row is clicked. Step 2 `#ins` (checklist + outcome, two columns): one header `.ihd` — back button `.iback` (Esc), ULD ID 19px mono + reason chip + serviceability / maintenance / flight chips on line 1, inspection title · type · contour · owner · zone on line 2, then WO + Open ULD 360° and the unit pager `.ipager` (‹ 1 of 28 ›, J / K). No footer bar: “Mark the rest as Pass” is a link in the checklist progress line; key shortcuts are in the button tooltips. URL keeps ?uld= / ?wo= so a refresh or deep link opens the same unit.
- 21 Oct 2026 Vision Review follows the same two steps (shared styles in `css/worklist.css`, loaded by both pages): overview `#ov` — title + purpose, **Start next review →**, six tiles (To review + AI damage, ID reads, Unknown IDs, Duplicates, Direction; overdue in red), card grid `.iqc c-<kind>` (chip + due · ID + confidence % · note · urgency · camera / zone / age + Review →). The queue column and the kind dropdown are gone. One item `#vr` (evidence + decision, two columns): the same header `.ihd` (back, ID + kind chip + serviceability / ops chips, title · type · owner · camera · zone · age, Open ULD 360°, pager ‹ n of N ›). Decision panel lost the role tag and the J / K hint line; letter keys stay on the answer buttons. After a decision the next item opens, or the overview when none are left; Esc goes back. ?uld= opens an item, ?kind= pre-filters the overview.
- 21 Oct 2026 Workshop follows the same two steps (worklist.css): overview — title + purpose, **Work on next order →** (most urgent open job that has an action; names WO, ULD and the step), six tiles (Open · Over repair SLA · Waiting on owner · Waiting for parts · Awaiting RTS · Released 24 h; they filter), toolbar with WO/ULD search and a Cards / Board switch. Cards `.iqc.woq c-<stage>` (stage chip + age / over SLA · ULD + WO · defect · SLA bar · tags · Next: step + Open →). Stage colours: New orange (.c-loc), Diagnosed blue (.c-review), Parts teal (.c-per), Owner approval brown (.c-approval), In repair indigo (.c-custody), Awaiting RTS green (.c-rts), Released grey (.c-other); board cards use the same left edge, over-SLA cards get a red outline; the board always shows the Released 24 h column. One work order `#wv` replaces the side sheet: header `.ihd` (back, ULD + stage chip + serviceability + tags, WO · defect · type · owner · shop · technician, Open ULD 360°, pager), left = stage stepper, defect & evidence (still, diagram, fact tiles `.wfacts`), diagnosis, cost, history; right `Next step` = the step as a question-size line, its reason, SLA box `.wsla`, one big primary button, then Release to service (gate) and Other actions (BER). Esc / J / K as in Inspections. ?wo= opens a work order, ?f= pre-filters.
- 21 Oct 2026 Alerts & Exceptions built on the same two steps (worklist.css + alerts.css): seven compact tiles in one row ≥1280px (Open + six categories with the dashboard chip colours), status switch with counts, cards `.iqc.alq c-<cat>` (timer red overdue / amber < 15 min, severity word right of the ID, owner bottom-right green or "Not acknowledged" amber). One alert `#av`: response-time strip `.aresp` (three steps `.asteps` done ✓ green · now accent ring · late red ring, bar `.abar`), evidence `.aev` (one or two stills), `.aunit` (chips, verdict, five facts), timeline reuses `.whist`. Next step: question, recommended box `.arec` (accent wash), Acknowledge as the big button (or owner card `.aown`), fixes as option cards `.obtn` (first one highlighted once owned; danger ones red when chosen), Assign / Escalate / Waive as three equal buttons. `.iwhy`, `.vq-q` and `.obtn` moved into worklist.css (shared by all four worklists).
- 21 Oct 2026 Transfers & Custody (worklist.css + transfers.css): six tiles (Open · Waiting amber · Disputed red · No camera proof teal · Completed green · Custody mismatch indigo, a link), cards `.iqc.trq c-<status>` with the proof line `.qproof` (green ✓ / amber), Who holds what table `.ptbl` (owner pills). One transfer `#tv`: handover cards `.thand` / `.tp` with status lines `.hs` (ok green · wait amber · no red), units table `.tunits`. New transfer form `.nform`: numbered sections `.nsec` (accent number circles), unit picker `.nunits` of `.nu` rows (checked = accent, blocked = faded with the reason in red), summary list `.nsum`. Moved into worklist.css so every one-item view shares them: `.asec`, `.arec`, `.afix`, `.aoth`, `.aev`, `.anote`, `.isign`, `.wgo`, `.wgo2`, `.wd-d`.
- 21 Oct 2026 Approvals (worklist.css + approvals.css, page in pages/admin with data-root="../"): five tiles (Waiting + Repair cost brown .c-approval · Write-off & retirement red .c-damage · Damage override purple .c-ai · Inventory adjustment orange .c-missing), cards `.iqc.apq` with the figure `.qamt` right of the ID and the change line `.qchg` (now → **after**). One request `#pv`: change row `.pchg` (Now grey · After tinted in the kind colour · the figure `.pbig`), evidence cards `.pcard` with `.pscale` (bar, dark tick = owner threshold, red tick = beyond-repair line) and `.pfacts`, unit list `.plist` (not found in red), due strip `.pdue`. Also fixed: alerts.html and transfers.html had data-page="workshop" (wrong nav highlight).
- 21 Oct 2026 Reconciliation (worklist.css + reconciliation.css): six tiles (accuracy · Not seen red .c-damage · Unexpected amber .c-missing · Wrong zone orange .c-loc · Wrong holder indigo .c-custody · Waived grey), a secondary **↻ Run check now** beside the primary, view switch with counts, zone filter chip `.rchip` (accent, ×). Cards `.iqc.rcq` with a Record / Seen block `.rsrc`. By zone table `.ztbl` (gap red when negative, amber when positive; accuracy bar `.zacc` green ≥ 99 · amber ≥ 95 · red). Trend uses Charts.mk (expected dashed grey, observed accent with a light fill). One difference `#rv`: three source cards `.rs` with a left edge (green agrees · red disagrees · grey no data), facts `.rfacts`.
- 21 Oct 2026 Flights (worklist.css + flights.css): six tiles (All · Departing 3 h blue · Departures with issues red · Units that may not fly orange · AI to confirm purple · Arriving 3 h green), cards `.iqc.flq` with a status chip (red issues · purple ✦ to confirm · green none) and the card edge in the same colour. One flight `#fv`: check rows `.fchk` (red ✕ / purple ✦ icon circle, left edge), summary tiles `.fsum`, ULD table `.ftbl` (rows that may not fly tinted red, AI rows tinted purple, check column ✓ / ✕ may not fly / ✦ confirm). Fix column: one `.isec` per problem unit with Swap (selected), Remove (danger), Inspect / Vision Review links as option cards.
- 21 Oct 2026 Inventory Audit (worklist.css + audit.css): five tiles (Open · In progress blue · Due today amber · Zones with differences red · Completed green), secondary **+ New audit** beside the primary, session cards `.iqc.auq` with a progress bar `.aubar` in the card colour. Session `#av2`: scan box `.ascan` (accent wash, 44px mono input), not-expected list `.aext`, expected grid `.alist` of `.au` rows (ticked = green wash), progress ring `.aring` (conic gradient, `--p` = percent), stat list `.apl`; Finish turns red ("n not found…") while units are left.
- 21 Oct 2026 Clean-up: top-bar search also finds records by ID (WO, AL, AP, TR / LUC, AU) in a **Records** group above Flights and ULDs, each opening its screen; placeholder “Search ULD, flight, WO, alert…”. Registry **Export CSV** downloads a real file (current filter, or the ticked rows); bulk **Raise inspection** asks for a reason and adds the serviceable ground units to the inspector’s worklist (others skipped and counted). Dashboard reconciliation rows open Reconciliation filtered to that kind.
- 21 Oct 2026 Camera & Model Health (worklist.css + cv-health.css): six tiles (uptime · Offline red · Degraded amber · Manual capture orange · OCR blue · Damage purple), camera cards `.iqc.cvq` with a three-figure strip `.cvm3`, zone table `.cvz`, model cards `.mcard` (7-day line, dashed baseline mark line), low-accuracy list `.drift`. One camera `#cv`: striped red **No signal** box `.nosig` when silent, figures `.cvfig`, reads-per-hour bars (silent hours red), coverage grid `.cvdot` (green / amber / red, current camera ringed in accent).
- 21 Oct 2026 Audit Trail redesigned after feedback ("I don't like the UI"): no big tiles — a slim row of scope chips with counts `.lgc` (All changes · Overrides & waivers red · Approvals decided · Location & custody · Serviceability & repair) and "n people active today"; one filter bar; the log is a dense table: header row `.lgh` + one line per entry `.lrow` (Time · Who · Record with a type-coloured dot · What changed with the after value bold · Reason), sticky day rows, selected row accent wash with a left bar, overrides marked by a red dot at the row start. Side panel calmer: type as a small coloured label, one-line lock note.
- 21 Oct 2026 Audit Trail now uses the **standard tabs and filter bar** (the ULD Registry pattern, styles moved to components.css): one-line panel header (title · hint · Export CSV), tab row `.rtabs/.rtab` with count badges (All changes · Overrides & waivers red · Approvals decided · Location & custody · Serviceability & repair), then `.rbar` = `.bigsearch` + `.rfil` dropdowns `.rf` with counts that follow the other filters (Record: all · Person: all · Period: Last 24 h) + **Clear all** `.rclear`, result count on the right. The entry panel behaves like the Registry inspector: closed at first (the log is full width), opens on a row click (`.alog.has-det`, 380 px), closes with × or Esc; J / K move the selection (and open the first entry).
- 21 Oct 2026 Audit Trail rebuilt on the **ULD Registry layout itself** (loads uld-list.css): `.reg` grid with the table panel `.reg-main` (header · tabs · search + dropdowns · inset `.tblwrap` table `.reg-tbl` with sticky header, selected row = `.sel` wash + accent bar · `.pager` 50 per page ‹ n / N ›) and the inspector `.panel.insp` docked as its own card only while an entry is selected (`.reg.with-insp`, 344 px): header `.ih.v-<state>` with the coloured edge (red override / waiver · blue system rule · green person), chips, `.iverdict` (before → after + reason), `.isec` sections Change · Who and when · Why · Same record as `.ir` label / value rows and `.iev`, actions pinned in `.iacts` (Open the record → · All entries for this record). × / Esc close, J / K or ↑ / ↓ move.
- 21 Oct 2026 Reports (uld-list.css frame + reports.css): standard header / tabs / search + Period dropdown; headline figure tiles `.kfig` (label, 22 px mono value, sparkline `.spk` green when the change is good / red when bad / grey when flat, change line, meaning) in an auto-fill grid; report cards `.rcard` with the category edge and chip, title, question, one live figure. One report: back button in the header, mock PDF / XLSX / e-mail buttons, primary **Export CSV**, standard `.rf` filters, key figures `.rfigs`, chart card `.rchart` (bars horizontal when more than 7 categories; legend colours = series colours), table in `.tblwrap`.
- 21 Oct 2026 Reports headline cards redesigned: 3 × 3 grid (2 at ≤1180, 1 on phones), card tinted toward its tone (green better · red worse · blue flat), label + change badge `.kpill` top row, 28 px mono value with "vs the week before · target", a full-bleed ECharts mini area chart `.kch` (smooth line, gradient fill, today marked by a ringed dot, dashed target line for vision and reconciliation, tooltip with date and value), footer with the meaning and Report →.
- 21 Oct 2026 Reports: headline grid is **4 across with or without the side panel**; columns follow the width the cards actually have (CSS container query on the report body): 4 · 3 (≤ 820 px of space) · 2 (≤ 620) · 1 (≤ 400); below 1120 px of space the cards tighten their type and padding; card internals are constrained to the card (min-width:0, label ellipsis) so the change badge and Report → never get pushed out; the comparison line sits under the value on every card so heights stay equal. Clicking a headline card or a report card no longer leaves the page: it opens a summary docked on the right like the Registry / Audit Trail inspector (`.reg.with-insp` + `.panel.insp`): header with the tone edge, the value + change badge, a larger chart with date and value axes (dashed target where there is one), This figure (now · start of period · change · target · meaning), the report's key figures and top rows, then **Open full report →** with Export CSV and Schedule e-mail pinned below. × / Esc close; the selected card gets an accent ring.
- 21 Oct 2026 Reports side panel now holds the **whole report** (no second click): dock widened to 460 px; for a headline figure — value + change, the figure chart, This figure — then the report: its question, its own filters (owner / zone / group by, which do not change the headline figures), four key figures, the report chart (horizontal bars when more than four categories), the full table (sticky header, scrolls inside, 60 rows, export has all) and the note; pinned actions Export CSV (real) · XLSX · PDF · Schedule e-mail. Catalogue cards say View →; links to a report (?r=) open it in the panel. The separate full-report page is kept only as a fallback.
- 21 Oct 2026 User Management (`admin/users.html`) in the Registry frame: avatar `.uav` (initials, tinted with the role's chip colour), person cell `.uwho`, form toggles `.tchk` (pill checkbox, accent when on), inline field errors `.ferr` shown only after the first Save, `.flink` (All / Clear) in a field label. Roles reuse the category chip colours (Controller blue, CV purple, Cargo orange, Baggage lime, Ramp teal, Inspector green, Workshop brown, Airline indigo, Supervisor pink, APOC cyan, Auditor grey).
- 22 Oct 2026 Ramp app **Scan redesigned**: the camera `.cam` fills the top (min 440px, radial dark gradient; green for RFID; brighter with the torch on — class `.lit`), floating mode switch `.mseg.sm` + round torch `.torch` (yellow when on), 250×170 frame `.frame`, location strip `.camloc` on the bottom edge; tap the camera or the centre button to scan (the centre button is the shutter on Scan, with an extra halo `.mfab.shutter`) — the inline "Scan the code" button is gone. *Can't scan? Type the ID* panel `.typer` overlaps the camera with rounded top; three decoded part tiles `.idparts` (Type / Serial / Owner; green known, red unknown). Bug caught in testing: a `torch` class on the camera collided with the torch button's style and shrank the camera to a 44px circle — renamed to `.lit`.
- 22 Oct 2026 Ramp app **Hand over and Accept redesigned**: same route card as Move (To tile empty-state until chosen; names wrap to two lines), receiver rows with a 44px code tile `.pc` (accent when chosen) and the kind + plain meaning, dashed "Scan another unit" `.addu`, Sent screen reusing `.cdone` (amber clock when saved offline); Accept: per-unit tick rows `.mli.hck` (30px box, green when checked), progress bar, "All checked" `.okt`. Fix: an airline that doesn't own the units is labelled and stored as **Interline**, not "Return to owner".
- 22 Oct 2026 Ramp app **Move and Report damage redesigned**: route card `.route` (From tile → accent arrow disc → To tile with accent ring, "To · change"), action/damage tiles `.atile` (2-column, 84px, icon + name + one-line meaning, filled accent when chosen), compact Details `.mdet` with a 4-way time segment `.seg4`, large photo tile `.photo.big`. Report damage moved from a bottom sheet to a full screen with three numbered steps. Fix: switching from Load to an action without a flight now clears the flight (it was being sent with a Receive).
- 22 Oct 2026 Ramp app: **no horizontal scroll, scrollbars hidden.** Grid children in `.mbody` now get `min-width:0` (the Home header's chip row could not shrink when a desktop scrollbar took 10px, so the page scrolled sideways by 5px); chip text truncates. Scrollbars are hidden on every scroll area inside the phone (`scrollbar-width:none` + `::-webkit-scrollbar`); touch, wheel and keyboard scrolling still work. Checked on all screens and sheets with real scrollbars enabled in the test browser.
- 22 Oct 2026 Ramp app **Count in four stages**: before `.chero` (zone + 46px expected number) + steps; running card `.crun-card` (accent ring, pulsing dot); counting focus screen — no tab bar, header action `.hact` "Finish", big progress `.cbigp` (52px number, 14px bar); finish screen `.cres` + breakdown `.cbreak`, not-scanned ID chips `.idchips`, answer cards `.cansb` (radio, accent when chosen), note `.cnote`; done screen `.cdone` (84px check with halo). The finish bottom sheet was replaced by a full screen.
- 23 Oct 2026 **Profile menu preferences**: 340px menu — Language select (shared control) · "Display preferences": five "Aa" size tiles with captions (selected = accent ring + tint), four round theme swatches with names and a ✓ (selected = accent ring), Light | Dark segmented switch with sun/moon icons and a "Press D" hint · Approvals / View as role (fold-out) / Reset rows · red "Sign out" footer. **Themes**: Forest #2E7D26 (default), Teal #0F766E, Petrol #0B5E7E, Slate #3F4C5C (night: #7ED957, #2DD4BF, #38BDF8, #A9B8CB).
- 23 Oct 2026 **Buttons**: primary filled #2E7D26 / white (hover #256B1F with a soft green glow, pressed #1F5C1A, focus ring); secondary #2E7D26 border on #EDF9EB with green text (hover #DCF2D6) for important second actions only; normal buttons neutral; danger red. Night: same primary; secondary on a dark green tint. **Colour tokens**: all colours are named in tokens.css (skin + fixed blocks) — ready for a theme switch.
- 23 Oct 2026 **"Next step" panel pattern (all detail pages)**: deadline card on top (label · big value · bar · owner/requested · target; red over, amber soon, green ok) → bold question + numbered steps → one solid green main button → action rows (32px icon tile, title + Recommended badge on the first, one-line effect, chevron; red tile for risky actions; links use the same row) → Other actions as plain buttons → audit note with a lock. Real choices keep radio rows (Inspections) and Vision Review keeps its keyed decision buttons.
- 23 Oct 2026 **Global consistency pass** (measured on every page with a computed-style sweep): segmented switches 26px / 12px padding in overview toolbars (one rule in worklist.css; per-page copies removed) and 22px inside panels; page-header secondary buttons 36px (Reports, Admin Overview, Inventory Audit, Reconciliation — like the back button); one search field everywhere (rounded box, search icon — overview `.wsrch` got the icon via CSS mask — UI font 12.5px; Registry/admin search no longer monospace); Registry status chips at the standard size; permission/menu matrix first header cell like other table headers; Register ULD form buttons 36px.
- 23 Oct 2026 **UI audit, shared details**: lock glyph = `R.LOCK` line icon (12px, follows the text colour); `color-scheme` per skin; `.rtabs` compact at ≤1280 px and with a docked inspector, wrapping when still too long; inspector verdict tones ok ✓ / warn ! (amber) / busy … / no ! (red); right-panel title "Next step" with the `R.pclock` status card first (Inventory Audit now uses it instead of the ring); idle-ageing bars run ok → waiting grey → amber → orange → red.
- 23 Oct 2026 **ULD 360° Now panel + Maintenance tab redesigned (flat & calm)**: `.u2-st` state strip (5 cells `.u2-c`: uppercase label · value/chip · since-when · source `.u2-src`; thin vertical dividers on `--card`; 2 × 3 ≤900px) · `.u2-two` = Where it is (`.u2-path`, `.u2-note`, `.u2-geo` pill) + Who has it (`.u2-chain .cn`) · `.u2-lc` segmented bar (6px segments; done soft green, now accent + ring, late red + ring; labels under) used for the 14-stage lifecycle and the 6-step repair (`.u2-rs`) · `.u2-spec` definition lists (10px label, 12.5px value) for Specification, Fits (`.u2-fit`) and the Maintenance facts · `.u2-next` line, `.u2-acts` buttons + `.u2-lock` note · `.u2-empty` tab empty state (title · why · link button).
- 23 Oct 2026 **ULD 360° timeline + Evidence redesigned**: timeline `.tlv` grouped by day ("Today · 23 Oct", "Yesterday · 22 Oct"); each event `.tv` = time (UI font, "1 h ago" only for today) · 28px source icon on a vertical line (camera green, tag blue, AI purple, geofence blue tint, message/person grey, current = filled accent) · coloured eyebrow (event type) + title + route "T2 BBA → **T2 Staging**" with In/Out pill, CURRENT / GEOFENCE / Confirmed / Late pills · right: "Camera 94% · CAM-…" and a "▶ View clip / ▣ View still" pill button (`.evb2`, id on hover). Source filter shows counts. Evidence caption `.fc`: what happened + route + direction, then camera · read % · who read it, then the clip id; recent camera events `.sg2` rows: time + day · type + place + direction · confidence pill. ≤1300px the still and the recent events sit side by side.
- 23 Oct 2026 **Work order (Workshop) redesigned**: journey tracker `.wtrack` (connected 26px circles: green ✓ done, accent ring = now with an amber "what it waits for" caption, grey upcoming) · bordered cards `.wcard` (12px radius, uppercase label + right meta): **Damage** (diagram with caption naming the part + defect in 19px + four pills `.wpill` Severity / Found by / Opened / Repair SLA tinted by state, camera still and inspection note when present) · **Repair plan** (technician initials + diagnosis, parts as rows `.wpr` with stock pills `.wst`, labour, 18px estimate, approval meter with the owner's name and limit) · **Activity** (vertical timeline `.wtl`, newest first, accent dot). Header names the owner in full.
- 22 Oct 2026 Console **profile menu** `.pop.pmenu` (328px): header card (40px initials, name, scope) · Approvals row with icon tile `.pi` + red count `.pc` · "View as role" as a 2-column grid of role buttons `.prb` (current = accent tint) with "Exit preview · role" above it when previewing · Reset prototype data · Sign out in red. The header chip always shows the name (no longer hidden below 1700px).
- 22 Oct 2026 Console **header right side**: one 32px height for everything — round ghost icon buttons `.hib` (alerts with 99+ badge, SVG moon/sun), a single time pill `.htime` (mono clock 14px + date + IST/UTC mini switch, active = accent tint), profile chip `.hprof` (card pill, 26px filled initials, "Master Admin" only, chevron that flips when open); icon buttons have the card background + edge too. Below 1700px the name hides; below 1280px the date hides.
- 22 Oct 2026 Ramp app **scale pass** (40,000+ units): search field `.mq` (44px, icon left, clear ×, same look as the other inputs); "Show N more · N left" button `.mmore`; Inspect filter chips `.ifilt .mchip.sm` with counts; Home breakdown line `.hbd`; badge `.nb.w` for 99+; handover scan mode `.hscan` + last-checked line `.hlast` + folding "Checked · N" `.hdone`; grouped figures use the UI face with tabular digits (mono spread "1 , 526").
- 22 Oct 2026 Ramp app **Your zone card** `.zcard2` (Home): zone name + plain status pill `.zst` (green "Room for N" · amber "Nearly full" ≥ 90% · red "Full" / "Over capacity by N"), three labelled figures `.zfig` (units here · free places · cameras recording, or amber "no camera — record moves"), labelled bar `.zbar2` + "N% full · capacity C", then "Needs a look · N" rows or a green "Nothing in this zone needs a look". The duplicate Change link was removed (the header chip changes the zone).
- 22 Oct 2026 Ramp app **compact headers**: status bar 42px; root screens a 21px title in a ~44px bar (was 26px large title); inner screens back arrow 40px + 17px title + 12.5px subtitle; Home hero cut from ~230px to ~160px — one-line greeting "Good morning, Ravi", role · organisation on one line, a single row of chips (📍 zone ▾ · 🕐 time left · ends HH:MM), 4px shift line; unit card header says "ULD" (the passport shows the ID).
- 22 Oct 2026 Ramp app **list rows redesigned globally** (one `row()` for every list): fixed 44px icon tile `.lic` coloured by kind (AI purple · count blue · handover / RTS green · warning amber · problem red), small coloured label `.eb` above the title ("AI INSPECTION", "COUNT IN PROGRESS", "HANDOVER TO ACCEPT", "POSSIBLE DAMAGE"…), title = the object (mono ULD ID, handover, zone) instead of a repeated verb, detail wraps to two lines (never cut), due time as a chip under the detail `em.due` (red when overdue), chevron on the right. Replaces the variable-width tag pill that made titles ragged.
- 22 Oct 2026 Ramp app **Count redesigned** for first-time users (plain words, instant feedback): intro `.cintro` (big expected number `.cbig`, numbered steps `.csteps`), progress in words `.cnow` (28px "6 of 26" + 12px bar), last-scan card `.clast` (green ok / amber extra / grey already counted; 30px icon disc, 21px mono ID), list tabs `.ctabs` (count + label, selected = inverted), finishing summary `.csum`. The progress ring and the "Count scan" centre button were removed. Count scans give no toast (the card is the feedback).
- 22 Oct 2026 Ramp app: profile moved from the header / Home hero into the tab bar as **Me** (`.mtab.me`, 27px initials avatar), last item; the role's tabs and Me are split either side of the Scan button.
- 22 Oct 2026 **Ramp app redesign** (css/mobile.css rewritten): flat surfaces (space + uppercase headings `.bhd` instead of bordered boxes), one colour moment per screen — green Home `.hero` with the **Do next** card overlapping it, dark `.scanner`, status bar tinted to match; raised centre **Scan** button `.mfab` (64px, accent, 5px ring) in the tab bar; inner screens hide the tabs and use a bottom action bar `.mfoot` with a summary line; unit **passport** `.pass` (6px status band, 30px mono ID, 2×2 facts `.pgrid`); single message `.note` (4px left edge, p1/p2/ok/gap); numbered steps `.step` with ticks; Count progress **ring** `.ring` (conic gradient); inspection items `.ichk` with filled OK/Defect/N/A states, severity buttons `.sev`; queue dots `.qdot` (failed red, waiting amber, sent green); toast placed just above whatever bottom bars are showing.
- 22 Oct 2026 Ramp app FRD alignment: read-method segment `.mseg`, RFID tag-reader animation `.vf.rf`, coverage line `.covl` (green covered / amber manual), required check `.isign` with a box, per-defect comment `.dnote`, video evidence tile `.photo i.v`.
- 22 Oct 2026 Ramp app Home: shift strip `.hstrip` + You're-at chip `.hhere` (accent-tinted), waiting card `.hwait` (amber), **Do next** card `.dnext` (accent ring + 4px edge, kicker, 19px title, full-width primary; green edge for All clear), quick tiles `.qgrid`/`.qtile` (88px, accent icon), zone card `.zcard` with capacity bar `.zbar`, today counters `.htoday`, purpose hint `.hint-int` on the scanner.
- 22 Oct 2026 Ramp app navigation: header back arrow `.mback` (44px), status-bar waiting pill `.sig em` (amber), greeting `.mhi`, tab bar columns follow the role (2–4 tabs), larger outdoor type (secondary ≥ 13.5px). Grid rows in `.mbody` are `max-content` — the viewfinder used to overlap the Scan button when the offline banner took space.
- 22 Oct 2026 Ramp app: the note beside the phone was removed on request — the phone frame sits alone, centred.
- 21 Oct 2026 Ramp app (`css/mobile.css`): same tokens as the console (day default, night from the profile sheet); 52px main buttons (`.mbtn`, accent fill for the one primary), 44px chips (`.mchip`, pressed = accent ring), 56px list rows (`.mli`), unit card `.ucard` (24px mono ID), warnings `.uwarn` (amber / red / green), audit counters `.mcnt`, inspection items `.ichk` with OK / Defect / N/A, bottom sheet `.msheet` for reasons, toast at the top so it never covers the footer button, bottom tab bar with badges.
- 21 Oct 2026 Setup lists (`css/pages/setup.css` + users.css form parts): `.su-tbl` cells (sub-line 10.5px ink-3, right-aligned mono figures, dimmed retired rows), `.sulist` label/count list in the panel, `.subar` small stacked bar. All master-data screens share it.
- 21 Oct 2026 Menu Assignment: grid reuses `.ro-mx`; sidebar preview `.mnav` (card, section labels, 34px rows `.mnr`, hidden rows dimmed); switch `.tsw` (32 × 18, accent when on — scoped to the panel so the global checkbox style doesn't flatten it); mismatch mark `.mmk` amber "!".
- 21 Oct 2026 Thresholds Management: value slider `.trange` (6px track filled to the value in accent, 18px ring thumb, 2px default tick `.tdef`), exact value in the shared `.fld` input (mono, right-aligned), big value `.tbig` 28px mono with "was …", impact line reuses `.iverdict`.
- 21 Oct 2026 Admin Overview (`admin/index.html`): attention rows `.adr` (3px edge + tinted 32px icon tile `.adi` in the severity colour, action word → on the right), setup cards `.adc` (category edge like the report catalogue, mono key figure 18px), latest changes `.adlog`, "Screen coming" pill `.soon` for areas not built yet.
- 21 Oct 2026 Role Management (`admin/roles.html`): permission bar `.pbar` (6px, accent = do, 35% accent = see), matrix `.ro-mx` (sticky header row and permission column, group rows, ● ◐ · at 17px), panel rows `.prow` with a small None · View · Do segment (changed row tinted accent-bg with "was …", deep-linked row outlined).
- 21 Oct 2026 Toasts no longer catch clicks (they held the docked panel's Save button for 4 s) and move to the bottom centre while a Registry-style inspector is open.
- 21 Oct 2026 Reports overview order swapped on request: **Report catalogue first** (right under the search, which finds reports), then Headline figures.
- 16 Oct 2026 Vision Review UI fix: queue cards are fixed to the column (single `minmax(0,1fr)` track, content clipped, compact "Ack in" timer) and list rows keep their natural height (`grid-auto-rows:max-content` — clipped boxes otherwise shrink to nothing in a grid); kind filter = separate wrapping chips; duplicate stills capped like the single still; evidence column adds "This ULD recently" (last 5 events) as decision context.
- 16 Oct 2026 Vision Review: queue card `.vqc` (kind tag `.vtag` — AI damage purple, ID read amber, unknown blue, duplicate red, direction neutral; confidence chip; amber urgency rail), evidence `.vbig` (still capped at min(860px, viewport-based) so overlay text stays proportionate; camera / time moved to the meta strip), frame thumbnails `.fr`, decision buttons `.dbtn` (22px shortcut key, title + consequence line; primary = accent ring; disabled = 50% with the reason), `.sugg` AI suggestion box (purple wash), `.ucard` registry match. OCR box turns amber below the auto-accept band (`.s-box.low`).
- 16 Oct 2026 Register form redesign: centred page (max 1360px) · numbered **step cards** (`.step`: 26px number badge that turns ✓ green / ! red / ! amber, title + one-line help, status pill Done · Needs a fix · Required · Optional, 3px left rail on error) · one **12-column field grid** (`.grid`, `.fld.s4/s8`) so every row aligns · all controls 36px and full width · read-only values with a lock glyph · **option tiles** (`.otile`, radio-style: title + explanation, accent ring when chosen) for the ID source and initial state.
- 16 Oct 2026 Register form: two-column form (6-column field grid, `.fld` labels, mono serial) with a sticky right panel — `.idprev` (26 mono ID; accent ring when complete, red when duplicate), `.checks2` live checklist (16px round markers: ✓ ok-green, ✕ p1, ! p2, ○ neutral), `.dupcard` (bad / warn rail + wash), `.rcard` camera-read radio cards (accent ring when chosen), `.lockedid` for the locked ID in edit mode.
- 15 Oct 2026 Registry / 360° components: `.bigsearch` (36px pill, mono input), `.pfbar` filter bar (labelled mono selects, *More filters*, dashed second row), `.fchip` removable filter chip (accent wash; blue for a dashboard hand-off), `.bulk` selection bar, `.verdict` (3px status rail: ok / warn / busy / no), `.ubanner` (one exceptional state, 4px rail + wash), `.tile` Now tiles, `.chain` custody chain (operator ring in `--p3` when it differs), `.lifes` 14-stage strip, evidence still with filled OCR / AI tags, `.tl` timeline rows with `CAM ✓` and `LATE` tags, `.ulink` (any ULD ID → its 360°, dotted underline).
- 15 Oct 2026 Live inventory redesign (user choice: composition bar): `.comp` = `.comp-head` (mono 26/700 headline numbers, 11.5 captions) · `.comp-bar` (22px trough on `--track`, 2px gaps, segments r4 in the data-viz bucket colours, hover brighten) · `.comp-legend` (6 `--card` cells: 9.5 uppercase key with a 9px colour square, mono 18/700 count, mono 10.5 share, mono 10 change) · `.comp-act` (28px pills; amber / red wash + ring only on breach). Gauges are no longer used in the KPI row.
- 15 Oct 2026 UX pass: **metric tile** `.kpi.kmet` (label `.kt`, value `.kv` mono 24/700, change `.kd` mono 10 "▲ 3 since 14:00", norm `.kn` 9.5) — neutral when normal; breach adds an inset 1px ring at 55% of `--p2`/`--p1` and colours value + norm. Gauges are used only for true ratios. **Alert group** `.alertcard.agroup` (panel background, inset ring) with an indented `.gopen` list behind a dashed `--edge-2` rule.
- 15 Oct 2026: P1–P4 retired. Alerts carry the FRD severity word, urgency is an amber `.urg` line (11/700 `--ink-p2`, ⏱), tasks use the neutral `.sev.task` chip and a `.alertcard.task` card with an `--edge-2` left border.
- 15 Oct 2026 audit: flight card `.flt` retired with the flight board; new `.loc-src` (location-source line with a 6px stacked bar) and `.own-ref` (2×2 reference strip). Manual-capture zones are marked with ◐ in chart labels. No assumption codes (PRD A#) appear in user-facing text.
- 15 Oct 2026 dashboard rebuild: `.segs` and `.lg` legend moved into components.css; reason dialog `.modal` / `.mscrim` / `.fld` (§7.17); flight readiness card `.flt` (built from `.qc`: 4px status edge, mono flight + countdown, segment strip per ULD); maintenance columns `.mcol` (`.chartwrap` look on `--card`).
- 15 Oct 2026: Live Map removed from scope; map-only sections (§3.4b, §7.12, map entries above) kept for reference only.
- FRD review (15 Oct 2026): state chip table per dimension (§7.6), source/late/confidence tags, FRD §13 priority table with escalation (§3.4a; Missing ULD base corrected to P2 to match FRD "High" and the code), FRD-driven patterns (§7.17).
- 26 Oct 2026 alert cards (`.alq`): four lines, one idea each: unit + time left / type + severity dot / one-line fact or urgency / zone · age + owner. No category chip on cards (edge colour + tooltip). Don't put full alert sentences on list cards.
- 26 Oct 2026 pick-one cards (`.rcard`, Register camera reads): 3-up grid of tiles, not stacked rows: radio + ID + confidence chip / reason / dashed footer with source + where·when. Same tile language as the overview cards.
- 26 Oct 2026 **Version 2 visual language** (user request): references `referances/1–8.png` replace the Apron Focus Console look. Colours sampled from the reference pixels. Status colours follow ref 8 (light tint chip + same-hue darker text; ref 8's own chip text was 2.1–3.8 : 1, so the text shade was deepened to ≥ 4.5 : 1). Brand = ref 8 blue `#3068FC` (Claude's recommendation, user asked for the best option); because blue is the brand, "in progress" moved from royal blue to ref 8 cyan `#00B4F8`. Font = Manrope (user choice) with tabular digits; Roboto Mono kept for IDs and codes only. New tokens `--tint-*`, `--ink-idle`, `--risk`, `--f-warn`. Previous file saved outside the repo as a backup.
- 26 Oct 2026 **Grey visibility fix + shared component layer (V2.0)**: pale greys re-measured (control edge `--edge-2` `#D3D8E1`, page `#F3F5F8`, `--ink-3` `#656A7D`); visibility rule in §3.2. One shared layer at the end of components.css gives every page the version 2 controls, chips (tint + deeper text, no ring or dot), tables (sentence-case header on a light well, 12px cell padding, IDs mono and other figures Manrope), side sheets (sentence-case tabs, plain section titles), fact strip, breakdown lists, deadline card and toasts. Top-bar search and round controls are white with a visible edge.
- 26 Oct 2026 **Dashboard rebuilt (V2.1)** with the same data: Live / Updated / Pause in the page header; figures card without a heading bar; **Needs attention in the right column directly under the figures** (in view at 1440 × 900; second on narrower screens); card header = title + one-line hint left, controls right (`.ch`, `.ch-t`, `.ch-a`); reconciliation as a compact list (name over meaning, count right); variant B keeps its own layout. Proven with a scripted before/after: 67 data and behaviour checks identical (clock-relative text aside), no console errors, Day + Night, 1920 / 1440 / 1280, no hard-to-see controls on any of the 31 pages.
- 26 Oct 2026 **Dashboard figures, user feedback:** page sub-line removed; each figure reads **number first, then its name** (CSS `order`, the shared `INV.render` markup is unchanged). States: **Default** flat on the card, hairline dividers, a dot names the group, colour only on a figure in breach · **Hover** light well (`--card`) with a visible `--edge-2` edge, name darkens to `--ink`, an arrow appears ("opens a list"), neighbouring dividers fade · **Pressed** well deepens to `--track` · **Focus** 2px brand ring + arrow.
- 26 Oct 2026 **Header v2.2 + chart hover (user feedback: "redesign header, still I don't like it"; "deep research of chart hover and popup")**: top bar rebuilt as one quiet bar — brand mark tile, plain bell and profile, clock as a reading between hairlines, search the only boxed field (§6). Dashboard page header: one status bar (Live · Updated · Pause). Charts: solid hairline grid, row / column hover band, hovered row lifts while the rest steps back, one tooltip card for all charts with the hovered segment marked, placement that never leaves the window (§8.3). Proven: 67 data and behaviour checks identical, no console errors, all 31 pages pass the visibility check in Day and Night with no sideways overflow.
- 26 Oct 2026 **ULD by zone rebuilt + Assigned in brand blue** (user: "I don't like this chart"; "our brand colour is not visible"): capacity tracks with status fill and % full column (§8.2); `--f-asg` brand blue for Assigned; Dashboard page header made compact (20px title, 32px status bar). 67 data and behaviour checks identical, no console errors.
- 26 Oct 2026 **Dashboard card hints removed** (user): no grey line under any card title (zone, ageing, reconciliation, maintenance, this shift). Card header = title left, controls right. The same facts stay in the chart labels, the figures and the hover cards.
- 26 Oct 2026 **Ownership & custody as stacked columns** (user asked for a column chart): one column per owner / custodian / type, largest first; code over its count under each column; status stack with the bottom and top ends rounded; 52 % slot width, max 26px; same hover band, lift and tooltip (§8.3). Variant B keeps horizontal bars in its shared panel. Reconciliation stays a list, not a pie: 97.7 % vs 2.3 % gives slivers, and its four kinds share two status colours, so a pie could not tell them apart.
- 26 Oct 2026 **Maintenance card redesigned** (user: remove "AI flagged", redesign): repair flow as seven tiles on `--card` (name 12/600 `--ink-3`, count 26/800 `--ink`, then a `--tint-p1` "n late" chip or a quiet "on time" / "in 24 h"; To inspect has no status line), joined by 16px round chevron markers; hover = white tile with `--edge-2` edge. Counts are plain ink (no purple / green). Repair SLA and Most common damage sit in two framed panels (1px `--edge`, radius 12) with their meta as small neutral chips; damage bars are brand blue (`--f-asg`) on an 8px track — an amount, not a status.
- 26 Oct 2026 **Maintenance follow-up** (user): flow tiles lose the round › markers; "n late" is plain `--ink-p1` text (no tinted chip). **Repair SLA** is now a 116px donut (CSS conic gradient, 2° panel-coloured gaps; `--ok` / `--p2` / `--p1`) with the worst state in the centre (count 26/800 in its status ink + name), beside it one row per state (dot · name over its meaning · count · share), and the **average turnaround as a gauge**: 8px track, brand-blue fill (red when over target), a 2px ink tick at the 48 h target with its label under the tick. Same counts and the same click-to-open lists.
- 26 Oct 2026 **Dashboard controls + Needs attention v2.3** (user): one control shape on the Dashboard — 34px high, 10px radius (`--r-ctl`) — for chart dropdowns, the alert filter, card buttons and the tab switcher (no pills). "Open reconciliation" / "Open workshop" are **primary** buttons. Tab switcher: 34px segmented control on `--card` with an `--edge-2` ring, 28px tabs at 7px radius, selected tab white with a hairline; counts are 18px badges (`--track`, selected `--accent-dim` / `--accent`). **Alerts are no longer grouped** — every alert and task is its own card: `--card` background, 1px `--edge`, radius 12, 14 × 16px padding, 10px between cards; inside, one 8px rhythm: tag + time · title 14/700 · body · urgency · owner · a hairline, then actions (30px buttons) with the deadline right-aligned. All elements share the same 16px inset (measured). "Show all n" / "Acknowledge all" went with the groups.
- 26 Oct 2026 **Maintenance trimmed** (user): the flow tiles show only the step name and count (no "on time" / "n late" / "in 24 h" line; tiles shrink to fit), and the average-turnaround gauge is removed from Repair SLA. The SLA donut and its three rows still show what is late; each step still opens its list.
- 26 Oct 2026 **Maintenance flow tiles: number first** (user), then the step name — CSS `order`, the same rule as the figures card; markup and data unchanged.
- 26 Oct 2026 **V2.2–V2.18: every page redesigned on the shared layer** (user: "update page by page, consistent, don't break anything, cards must not look AI-generated"). `css/v2.css` (§7.18) linked last on all 33 pages; source migrations for UPPERCASE, sub-11px text, pill shapes and dashed rules; Ramp app hero in brand blue. Proven per page against a frozen-clock baseline (text, rows, charts, dropdowns, every tab, first-row sheet): data and behaviour identical; only descriptive header sub-lines removed.
- 27 Oct 2026 **ULD 360° layout rebuilt** (user: "this page doesn't make sense"). One verdict strip in the header (verdict + what is wrong + its fix; the separate banner and the repeated status chips are gone, and the fix button shows once) → five state cards (a problem state is tinted) → main column: Location & custody (custody chain as three small cards), Lifecycle (stage named in the header; below 1360px only the current stage is labelled), History (tabs in the card header, the source filter / audit note on its right) | side column: Evidence, Specification + Fits. Data and actions unchanged (checked on 6 ULDs against a frozen-clock baseline). Also fixed: the CV Health `.mv b` 24px rule in `v2.css` leaked into the shared timeline (place names were 24px on ULD 360°, Reconciliation, Transfers, Vision Review); it is now scoped to that page.
- 27 Oct 2026 **ULD 360° Location & custody rebuilt**: two lists in one row style side by side (rule between) — Where it is: Airport › Terminal › Zone › Sub-zone › Slot as labelled rows on a thin chain, the most exact level marked; what is unknown is said in its own row; geofence chip under it. Who has it: Owner → Operator → Held by as the same rows, each with name + code + note; the current holder marked blue, an operator without an agreement red (interline agreed = amber). Operator now shows the airline's name beside its code.
- 27 Oct 2026 **Segmented switch v2.1 (every tab row and filter switch)** — colours reviewed and measured: track sunken (`--seg-track`, edge `--seg-edge` ≥ 1.3 : 1), selected tab lifted (`--seg-on`; Night is now lighter than the track — it was darker and looked pressed in), unselected label `--ink-3` (4.6 : 1 Day, 6.1 : 1 Night), count badge neutral (`--seg-n`), selected count solid `--accent` with `--seg-n-on-ink` (4.65 : 1 Day, 6.6 : 1 Night; was 4.19 : 1), alarm counts keep their colour, digits centred, keyboard focus ring. Tokens in tokens.css; rules at the end of v2.css.
- 27 Oct 2026 **Alert severity shown as the FRD words (§13: Critical · High · Medium)** on the Dashboard "Needs attention" cards (first chip, before the category; was only a tooltip) and on Alerts cards (was a small dot + word). One chip style (`.sb.asev` / `.sb.qsev`: filled dot, bold word; red · amber · blue). The severity values already followed FRD §13 type by type in js/priority.js (Repair SLA breach = Medium, High past 2× its threshold) — unchanged.
- 27 Oct 2026 **Page titles: no sub-text anywhere, one alignment** — removed the kept data lines (Reconciliation, Camera & Model Health) and the summary beside the title on Registry, Reports, Audit Trail and all 16 Admin pages; title 20/800 at 22px from the panel top everywhere (was 20px on the one-panel pages), centred on its buttons.
- 27 Oct 2026 **Flight card redesigned** (Flights overview; user: "looks boring"). Read like a boarding pass: airline monogram tile + flight number + airline · STD/STA countdown chip (amber ≤ 60 min) → route as the hero (22px codes, dashed flight path with a plane) with Departure/Arrival · Bay and aircraft · registration under it → "n ULDs" + one bar loaded → built-up → assigned in one brand hue dark → light (other states grey; Night has its own lighter steps) with a legend → footer: tinted red / purple with the first problem unit on its own line (2 lines max), or a quiet green "✓ No ULD issues"; Open → on the right. 4 per row at 1440. Same data, filters and open behaviour (frozen-clock diff: reorder only + airline code in the monogram).
- 27 Oct 2026 **Flight card v2.1 touch-up**: the stub (airline · flight · countdown · route) on its own `--card` surface, torn from the body by a dashed perforation with a half-circle notch cut into each edge; airline tile solid brand (`--btn-pri`); departures show "n% loaded" beside the ULD count, the bar full width under it; hover lifts the card and glides the plane 10px along its path. Card runs edge to edge (`.iqc.flc` overrides the shared card padding).
- 27 Oct 2026 **Flight card v2.2**: ticket stub and perforation removed — plain white card, one 1px `--edge-2` border all round, a rule above the ULDs. Hover: brand-blue edge + soft brand glow + 3px lift; the plane flies origin → destination along the route (1.8 s loop) while the path turns blue and the destination dot pulses; airline tile grows slightly; Open → slides 4px. All motion off under prefers-reduced-motion.
- 27 Oct 2026 **Flight card issue footer** = the plain "No ULD issues" footer (no tint); only the issue words are coloured (red; purple for AI to confirm).
- 27 Oct 2026 **Flight card issue footer**: one line like "No ULD issues" (the first problem unit and its reason removed — they are in the flight view), on a light tint (`--tint-p1`; `--tint-gap` for AI to confirm).
- 27 Oct 2026 **Flight card border fix**: the 1px edge (and the blue hover edge) is drawn by a `::after` layer above the content, so the tinted issue footer no longer covers the bottom edge.
- 27 Oct 2026 **Flight card ULD block v2 — theme-aware**: colours are one ramp of the theme primary (`--btn-pri` full · 58 %% · 26 %% over the panel; Night 70 %% · 42 %%), so Forest / Teal / Petrol / Slate recolour the bar, dots and the airline tile together (was fixed `--f-asg` blue). Header: "n ULDs" + share loaded as an accent badge; 10px bar with 2px gaps and rounded ends; stages as number-first columns (Loaded · Built-up · Assigned on departures, zero muted; arrivals show what they have, e.g. In flight) divided by hairlines. Checked in Day / Night and Forest, Teal, Slate, Petrol.
- 27 Oct 2026 **Real airline marks on flight cards**: `assets/airlines/<code>.png` for IndiGo (6E), Air India (AI), Akasa Air (QP), SpiceJet (SG) — the image is the 34px tile (own colours, not themed); other airlines keep the lettered tile in the theme colour. Add an airline = drop `<code>.png` in assets/airlines and add the code to `LOGO` in js/pages/flights.js. QP and SG have no flights in the mock data yet.
- 27 Oct 2026 **Airline marks for every airline in the data**: added EK, EY, QR, SQ, BA, LH, AC to `assets/airlines/` (each airline's own square site icon via Google's favicon service; QR's is 16px, so its oryx was cropped from the Wikipedia logo into a 128px white tile). Tile gets a 1px edge (outline) so white marks stay defined. All 19 flight cards show a logo. Trademarks of their airlines — fine for this internal prototype; a production build should use logos supplied under each airline's brand terms.
- 27 Oct 2026 **Flights figure tiles: colour dots removed** (number + label only). The flight cards carry no category chips for a dot to match; other worklists keep their dots (they match the chips on their cards).
- 27 Oct 2026 **Alert card redesigned** (Alerts & Exceptions; the flight card's family). White card, one grey edge drawn above the content; top: category icon tile in the category colour (matches the figure-tile dots) · alert type (wraps to 2 lines) · category name (hidden when it equals the type) · FRD severity chip; then the unit (mono) · zone; the one fact (or ⏱ urgency in amber); response time — "Overdue 22 min" / "Acknowledge in 2 min" / "Resolve in …" with the target and a 4px bar of the target used (red overdue · amber < 15 min · theme colour otherwise); footer: owner (amber dot "Not acknowledged" / green dot name) · raised · Open →. Hover = brand edge, glow, 3px lift, icon grows, Open → slides (off under reduced motion). Closed cards share the layout with the outcome chip and ULD 360° →. Same order, filters and counts (38 / 27 / 11 / 0); open unchanged.
- 27 Oct 2026 **Alert card — calmer colour**: colour only on the severity chip, the time words (red overdue · amber < 15 min) and the owner dot. Icon tile neutral (`--card` + edge, `--ink-2` icon — the shape names the category), time bar a grey fill, owner text `--ink-2`.
- 27 Oct 2026 **Alert card v2.1 — evidence, ring, avatar** (research: camera event tiles show a first-frame thumbnail with camera ID; incident tools put the response timer and the owner up front). Camera-detected alerts (unit known; not Repair SLA / Inventory / Inbound — the alert view's own Evidence rule) show a 92px 16:9 still (`R.still`, OCR box, AI box on damage, first sighting on duplicates) with the camera under it, cropped in 1.4× and zooming on hover — 23 of 38 cards. Response time = a 22px ring of the target used (red overdue · amber < 15 min · grey) beside the words; the flat bar is gone. Owner = initials avatar, or a dashed empty circle for "Not acknowledged". Same cards, order and counts; open unchanged.
- 27 Oct 2026 **Alert card v3 — the flight card's structure** (user: remove the category sub-text and the camera still; match our standard). Icon tile (neutral) · alert type · severity chip → unit · zone → the one fact → number-first columns: time over / left (red overdue · amber < 15 min) · Target · Raised → footer: "Not acknowledged" (amber) or "✓ owner" (green) · Open →. Ring, avatar and camera thumbnail removed. Same spacing, edge, hover and motion as the flight card. Same cards, order and counts; open unchanged.
- 27 Oct 2026 **Alert card v3.1 refine**: icon tile = theme primary with a white mark and soft glow (the flight card's airline tile); top row fixed at 38px and the fact at exactly two lines (17.5px line box), so unit, columns and footer line up across every grid row; unit ID 16px; on hover the tile grows with a stronger glow and a Critical card's severity dot pulses (off under reduced motion).
- 27 Oct 2026 **Alert card alignment**: unit row fixed at 22px (a zone name in the UI font and a ULD ID in mono now take the same height) — the time columns sit at the same offset on all 38 cards.
- 27 Oct 2026 **Alert card v3.2 — unit row + fact panel**: ULD ID left, zone right with a pin icon (the flight card's sub-row); the one fact in its own 52px panel with an icon — urgent: light amber + clock (replaces the ⏱ emoji), fact: neutral + info, closed outcome: check; up to two lines, full text on hover. All 38 cards still line up.
- 27 Oct 2026 **Alerts: severity filter** — a second segmented switch beside the status switch: All severities · Critical · High · Medium (FRD §13 words), each with its colour dot and a count. Every count respects the others (tiles, status, severity, search), so a number always equals the cards you get. Kept in the URL (`?sev=p1|p2|p3`); Clear filters resets it; closed alerts filter by their severity too.
- 27 Oct 2026 · Alerts card: fact panel made compact — one line, 34px tall (was 52px, two lines); full text in the hover tooltip.
- 27 Oct 2026 · Flight view redesigned in the card's language: one-line header (airline mark · flight · airline · direction · verdict · pager); boarding-pass panel (route with plane path · STD/STA in · local time · bay · aircraft); ULD panel (count · % loaded · theme-ramp bar · stage columns · may not fly · AI to confirm) replacing the four summary boxes; check rows on the card surface with an icon tile and a 'May not fly' / 'To confirm' tag; ULD table framed; Next step headed by the ULD ID. Card stage logic shared via stages()/bar()/stcols(); data and actions unchanged.
- 27 Oct 2026 · Flight view v3 (user: 'still not looks good'): boxes-in-boxes removed — one soft flight strip (BOM ✈ DXB with 'STD 16:10 · in 1h 35m' on the path · Bay · Aircraft); one-line ULD progress (count · stage counts · % loaded · 4px theme bar) replacing the two panels; 'Needs attention · n' check rows; ULD table gets tabs All · With issues · per stage (shown only when they split the list; reset per flight). May-not-fly / AI-to-confirm counts dropped from the summary — the check rows carry them.
- 27 Oct 2026 · Flight view: ULD table problem rows lose their fill, get a 3px left edge (red / purple); 'Needs attention' rows take a light tint of their colour (icon tile white on it).
- 27 Oct 2026 · Flight view: fixes moved onto the 'Needs attention' rows (one row per problem unit: reasons, then Swap for … [primary, with where the swap unit is] · Remove from flight · Inspect it · Resolve in Vision Review). The separate Next step panel is removed and the flight takes the full width; the audit note joins the footer note. Arrivals keep no fixes, as before.
- 27 Oct 2026 · Flight view: 'Needs attention' cards side by side (two columns, one under 900px; actions pinned to the card bottom; the all-clear row spans the width).
- 27 Oct 2026 · Alert view redesigned in the flight view's language: one-line header (blue category icon tile · alert type as the title · severity chip · owner / Not acknowledged · Escalated · ULD 360° · pager); soft strip (ULD ID + zone, or the zone · alert ID · raised · routed to · category) replacing the grey sub-line and category chip; 'What happened' on a white panel with an info icon and the urgency as an amber pill; response steps as numbered nodes joined by a line (the live clock and bar stay only in Next step, no duplicate bar); evidence beside 'The ULD now' (verdict on a tint, chips, five facts as rows); alert timeline as dots on a line. Next step panel and all actions unchanged.
- 27 Oct 2026 · ULD 360° v3: one-line header (back · blue type tile · ID · type name · flags · More actions; the 'type · owned by' sub-line moves to the type name's tooltip — owner stays in Custody and Who has it); the verdict strip becomes a tinted attention card with a white icon tile; the five state cards become one soft strip inside the header panel (hairlines between, problem state keeps its tint). Registry drawer v2: header with the type tile (coloured left edge removed); verdict as a tinted card with an icon tile; chips; a soft strip (location + dwell · last seen + source · flight); Exact place / Who as label–value rows; Recent activity as dots on a line. Actions unchanged.
- 27 Oct 2026 · Dashboard 'Needs attention' cards rebuilt in the Alerts page card's family (dac): white card with one grey edge (no coloured left bar); blue icon tile (category icon for alerts; eye / shield / clipboard for Review / Approval / Inspection) · title · severity chip (alerts) or kind tag (tasks); unit row (ULD or ID · zone with pin · raised ago); the message in a soft panel (2 lines); footer with Acknowledge or ✓ owner · Details / task buttons · timer. Category label and routing moved to the card tooltip. All actions unchanged.
- 27 Oct 2026 · Dashboard Needs attention cards: hover = the Alerts card's (lift 3px, brand glow, 1.5px brand edge, icon tile scales 1.06); keyboard focus inside a card shows the brand edge; reduced motion keeps it still.
- 27 Oct 2026 · Dashboard Live inventory KPIs restyled as the Alerts & Exceptions tiles (.itile): separate soft tiles (--card, 1px edge, 12px radius, 12px gap) · number 26px/800 first · dot + 12.5px label (Total ULD gets the grey dot like 'Open alerts') · hover = white tile with --edge-2, label darkens · press = brand edge. Dividers and the hover arrow removed; number colours and shares unchanged.
- 27 Oct 2026 · Live inventory KPI tiles: hover / keyboard-focus breakdown tooltip (js/inventory.js, drawn with Charts.tip so it matches the chart tooltips). Rows add up to the tile: Total = on the ground · in flight; Serviceable = unassigned · assigned · in flight · missing; Under repair = unserviceable · in quarantine (+ 'n over the 48 h SLA' warning); Assigned = assigned · built-up · loaded; Unassigned = ready to allocate · in transit · held by a flag; In flight = inbound to BOM · away from BOM (· outbound when linked); Missing = by last-seen zone. Then the change since shift start, the definition, 'Click to see these ULDs'. Native title removed (aria-label keeps the summary).
- 27 Oct 2026 · KPI tooltip trimmed (user: too much detail): tile name + number, then the breakdown rows with their counts only — definition, shares, warnings, change since shift and the click hint removed.
- 27 Oct 2026 · Transfers & Custody cards rebuilt in the flight card's family: blue icon tile (handover ⇄ / return to owner ↶) · transfer ID + kind · status chip (Disputed red · Waiting amber · Completed green · Cancelled grey); the handover as a route (giver ━ box ━ receiver, party names under); units in a soft panel (all IDs on hover); number-first columns (Waiting / Accepted · Where · Camera proof ✓ Seen / None); footer = the dispute on a light red tint, or 'Waiting for X to accept' (red when over 2 h), or '✓ Custody with X'. Hover = brand edge drawn above the content, 3px lift, glow, the box travels giver → receiver, Open → slides.
- 27 Oct 2026 · Transfers 'Who holds what' table → party cards in the transfer card's shell: party tile (airline mark from assets/airlines when known, else the code on the theme colour) · name · code + Ground handler / Airline; units held now as the hero number; owners as chips in the soft panel (rest in the +n tooltip); Coming in · Going out · Disputed columns (zero muted, disputed red); footer 'n open transfers · Transfers →'. Click filters the transfers by that party, as the row did.
- 27 Oct 2026 · Transfer view v2: one-line header (back · icon tile · transfer ID · kind tag · status chip · camera-proof chip · pager; the grey sub-line moved into the strip); the handover as a soft strip (From · gives SGS ┄box┄ BCT To · receives, each with its step — sent / waiting / accepted / disputed — then Where · Receipt (LUC) · Units); the dispute as a red-tinted attention card with a white icon tile; Units table framed. New transfer v2: header without the sub-line (kind tag appears once chosen); Who beside Where; From ┄box┄ To inline; white step panels with blue numbered tiles; unit tiles 8px radius, selected = accent tint + edge; Summary opens with the route preview (SGS ┄box┄ BCT / ?). Neutral chips (no camera proof · cancelled) soft, not dark. Send, Accept, Dispute, Cancel unchanged.
- 27 Oct 2026 · Reconciliation difference cards rebuilt in the alert card's family: blue kind tile (not seen 🔍 · unexpected ? · wrong zone pin · wrong holder ⇄) · kind · 'Open 5d' chip (amber > 24 h, red > 72 h); ULD + zone with pin; Record vs Seen in one soft panel (2 lines each); footer type · owner name · Reconcile →; hover = brand edge, lift, glow, tile grows, arrow slides. One difference v2: one-line header (back · kind tile · kind · open chip · flags · ULD 360° · pager); soft strip (ULD + zone · type · owner · open for · found by check); 'The difference' on an amber-tinted card with a white ! tile; the three sources as white cards with ✓ / ✕ / – tiles; sighting beside 'The ULD now' (chips + facts as rows). Fixes and Next step unchanged.
- 27 Oct 2026 · Reconciliation card: Record vs Seen redone as two tight rows (icon tile · small label over a one-line value, full text on hover, hairline between) — no forced two-line gaps or floating label column.
- 27 Oct 2026 · Reconciliation 'Waived & closed' list → read-only cards in the difference card's shell: kind tile · kind (or 'Difference') · Waived (amber) / Closed (green) chip; ULD + zone (or the zone); the waiver reason / outcome in the soft panel with a check icon; footer who · when · ULD 360° →. No hover lift.
- 27 Oct 2026 · Reconciliation view switch: every list view now carries its count (Differences 10 · By zone 6 = zones with something to fix · Waived & closed 2); Trend 24 h (a chart) has none. Counts follow the zone filter and the search, redrawn on each keystroke (views() · zoneRows() · closedItems()).
- 27 Oct 2026 · Reconciliation Waived & closed cards were stretched to the full panel height: the waived modifier class 'wv' collided with workshop.css .wv (the Workshop view grid, height = viewport). Renamed to 'waived'.
- 27 Oct 2026 · Inventory Audit redesign. Cards (flight card family): scope tile (pin = zone · grid = airport-wide) · where + audit ID (+ zones) · status chip (In progress blue · Planned neutral · Overdue red · Completed green); n of N counted + % badge + one 4px bar (by camera, then by hand, theme ramp); By camera · By hand · To count / Not found columns; the reason in a soft panel; footer who · when (amber < 3 h, red overdue) · Start / Continue / Result →; same hover. 'Zones with differences' cards in the same shell. Detail: one-line header (back · tile · where · status · ID · zones); soft strip (Reason · Counted by · Started / Planned / Finished · Expected units); planned and result notes as tinted attention cards (accent · green · red); scan box a white panel with an accent edge; unit tiles, extras and tables in the white-panel style. + New audit and + Airport-wide audit now open their own page (?new=1 · ?new=airport) instead of the generic reason dialog (whose Now → After box made no sense here): 1 Scope (One zone | Airport-wide) · 2 Where — zone tiles with expected units, cameras / camera out, Reconciliation differences, an audit already open (airport-wide shows every zone included) · 3 Reason (same choices) · 4 Note (still required, 3+ characters); Summary with the scope preview, expected units, camera cover, reason, Start audit + what is missing. Deep links ?zone=…&new=1 unchanged.
- 27 Oct 2026 · Inventory Audit: + New audit and + Airport-wide audit are back to the popup (user: the popup is good) — the separate New audit page, its ?new=1 / ?new=airport links and its styles are removed. Cards and the audit view keep the redesign.
- 27 Oct 2026 · Popup motion (global): the dialog (UI.reason) fades and lifts in with a soft scale and fades out on close; the side drawer (UI.drill) slides in/out from the right with its backdrop fading; dropdown menus (UI.pop) ease in. One easing (--ease-pop). Reduced-motion turns it off.
- 27 Oct 2026 · Inventory Audit count record + evidence drawer redesigned: ULD cell with a how-icon tile (camera / scan / tick / ramp app) and type · owner, tinted how chips, direction arrows, evidence as a button with the camera read meter. Evidence drawer: summary bar (how, still, read %, Counted), camera still, 3x2 fact grid, info note, actions. Same data and actions. Popup motion: with reduced motion (Windows animations off) popups now cross-fade instead of snapping; the empty drawer tab bar (a stray dot) is hidden.
- 27 Oct 2026 · Inventory Audit Zones + Count record tables: grey fill and box removed; white header with a rule, like the Registry table.

- 27 Oct 2026 · All tables: header row is a light grey band (--card) over white rows — one rule in v2.css overrides the white headers on the Registry, Reports, Roles, ULD 360° and the audit tables.
- 27 Oct 2026 · Vision Review redesigned: queue cards like Audit/Transfers (kind icon tile, ULD ID, kind · zone, due chip, what the engine saw, confidence bar with the auto-accept line, urgency strip, camera · ago, Review →, hover lift; cards in a row share one height). Review screen: kind tile in the header, white image well, Detection as a soft strip, Decision panel with a kind tag, calmer cards and answer buttons (primary one tinted, Not a ULD / Reject in red text). Same data, same keys and decisions.
- 27 Oct 2026 · Vision Review queue: 5 cards a row on wide screens (4 under 1500px, 3 under 1180px, 2 under 860px, 1 under 560px). Due chip moved to the card footer and camera · ago under the note, so the ULD ID is never cut off.
- 27 Oct 2026 · Vision Review card: the engine note and camera / time sit in one soft box, with camera and clock icons. Review screen v3: one-line header (no sub-line; title and unit moved into a facts strip under it: Detection · Camera · Detected · Confidence, or Sighting A / B / Gap for duplicates), white evidence well, history in a white card, the Detection section below the image folded into the strip. Decision: confidence is a tinted status card on top (green / amber / red, purple for AI damage) with the auto-accept line, then the question, what the AI says, the unit, the answers.
- 27 Oct 2026 · Vision Review evidence: a single camera still is now the same size as each duplicate sighting (half the well); the frames take the other half as three cards (thumbnail + before / at detection / after + time).
- 27 Oct 2026 · Inspections redesigned. Queue cards now use the Vision Review card (kind tile: wrench / sparkle / flag / calendar; ULD ID; kind · type · owner; why-it-is-here box with zone and work-order icons; urgency strip; due chip + Inspect →; 5 / 4 / 3 / 2 / 1 per row) — the card, header-tile and facts-strip styles moved from vision-review.css to worklist.css so both pages share them. One inspection: one-line header with the kind tile (no sub-line), facts strip (Inspection · Owner · Location · Due), white diagram and checklist cards (selected check tinted), Outcome with a kind tag and a tinted status card on top (checked n / N, segment bar, the suggestion), tally as a strip, outcome buttons lift on hover (Failed / Quarantine in red text). Same checks, keys, suggestions and recording.
- 27 Oct 2026 · Inspections check colours: rows stay white in every state (the v2.css row tint is overridden); the state shows as a 3px left edge and the number circle — grey open, green pass, amber within limits, red beyond limits, grey N/A, purple AI suggested / to measure; the selected check adds a blue ring. Defect fields sit in a grey box; verdict chips use the tint tokens.
- 27 Oct 2026 · Workshop redesigned. Cards use the shared queue card (stage tile: plus / clipboard / box / person-check / wrench / shield-check / check, x for written off; ULD ID; WO · type · owner; defect box with the next step; repair-SLA bar green / amber / red, turnaround when released; tags row; stage chip + Open →; 5 / 4 / 3 / 2 / 1 per row). Board: grey columns, white cards with a hover lift, SLA bar in green / amber / red. One work order: stage tile in a one-line header (no sub-line), facts strip (Work order · Owner · Repair by · Repair SLA / Turnaround), journey and job cards kept; Next step panel has a stage tag; release gate tinted green when ready. Same actions and data.
- 27 Oct 2026 · Camera & Model Health redesigned: camera cards use the shared queue card (camera tile, camera ID, zone · position, what-is-wrong box with last read / coverage icons, Uptime · Accuracy · Reads/h figures, ticket tag, status chip + Open →, 5/4/3/2/1 per row). By zone: rows with an offline camera get a red left edge, degraded an amber one. Models: white cards, larger figures; drift rows white with an amber left edge. One camera: camera tile in a one-line header (no sub-line), facts strip (Zone · Silent for / Last read · Coverage · Calibrated), white figure, chart and coverage cards, status tag on Next step.
- 27 Oct 2026 · Reports redesigned: report cards are white with a category icon tile (box / wrench / eye / chart, clock for the Audit Trail link), title + category, the question, the lead figure and View → (hover lift + accent edge like the other modules); headline-figure cards are white with the same hover; the side panel's four figures form one divided strip, its chart sits on a white card and its table drops the box (white rows, grey header); the full report page uses the same strip and card.
- 27 Oct 2026 · Reports bug fix: value-axis labels of the report charts show 5k / 10k for large numbers and hide overlaps (the side-panel chart printed “20,00025,00030,000”).
- 27 Oct 2026 · Audit Trail: Who shows an initials avatar (a gear for system rules); override / waiver rows get a red 3px left edge. Layout stays the Registry frame.
- 27 Oct 2026 · Admin Overview redesigned: attention rows are white with a 3px left edge in the urgency colour (red / amber / blue) and a tinted icon, instead of a tinted row; setup-area cards are white with a solid icon tile, the key figure, the detail line and Open → (hover lift + accent edge like the other modules); the latest-changes list is a white card with row hover.
- 27 Oct 2026 · Approvals redesigned: waiting and decided requests use the shared queue card (kind tile: wrench / archive / sparkle / scale; ULD or zone; kind · request ID; amount on the right; request note box with person and time icons; now → after line; due chip or Approved / Declined + Decide → / ULD 360° →; 5/4/3/2/1 per row). One request: kind tile in a one-line header (no sub-line), facts strip (Request · Requested by · Decided by · Due).
- 27 Oct 2026 · User Management: rows that need action get a 3px left edge — red for Locked, amber for Needs review / Invite expired (same rule as the other tables).
- 27 Oct 2026 · Admin fixes: Integrations — a lagging connection now shows the amber warning verdict (was neutral blue); tab strips stay on one line when the inspector is docked and scroll sideways (Thresholds and Locations wrapped onto a ragged second row).
- 27 Oct 2026 · Bug fix (Map): data/ops.js read M.flightByNo[‘6E 1715’] on pages that do not load data/flights.js, which threw and stopped the ops data step on the Map; the lookup is now guarded and uses its existing 300-min fallback.
- 27 Oct 2026 · Map fixes: (1) priority labels said “Critical Critical” / “High HIGH” — R.PRI n and label are both the word now, so Map legend, exception rows and the shared queue (js/queue.js) print it once, in sentence case; (2) clicking a zone threw (PRI.LENS undefined) and the zone inspector never opened — it now uses the Map’s own LENS labels; (3) queue strip: white cards with the priority edge and the shared hover, counts / clocks / chips in the UI face, the detail text ends in … instead of being cut (js/priority.js wraps it).
- 28 Oct 2026 · Side drawers (UI.drill): the grey sub-line under the title is gone — drawers take `facts` and show them as a strip under the header (label over value, thin dividers; the last cell takes the rest of the width and wraps). Alert: Alert · Priority · Raised · Routed to. Flight: Movement · Aircraft · Source (STD/Bay already sit in the summary below). ULD list: ULDs (updates live with the filters) · Area · Shows. Inventory Audit evidence: Count · Scope · Counted (when; how sits in the card below). `sub` still works for any older caller.
- 28 Oct 2026 · Live Map: zone priority markers ride just right of their zone label and drop under it when they would cover a neighbour (they sat on the zone corner and overlapped “T2 BBA”, “T1 BBA”, “Cargo Store”); markers, zone counts, pins and map-key chips in the UI face (no mono); building captions get a halo so dashed edges don’t cut through them; the Area switch has room after the breadcrumb.
- 28 Oct 2026 · Live Map inspector: one-line title + a Zone · Area (or Type · Owner) facts strip instead of the sub-line and duplicate code chip; stat tiles white with an edge and UI-face numbers; “why this priority” rows white with the priority left edge, breach clock in the UI face.
- 28 Oct 2026 · Bug fix (Map · Core KPIs): the drawer showed seven KPI cards squeezed into one 144px column since the shared KPI strip became a single .kp-row — it now spans the drawer, Total full width then two per row, cards in the dashboard style (dot + label, UI-face numbers, alarm cards with a 3px edge).
- 28 Oct 2026 · Map key: priority keys on one wrapping row; overlay list one per line (“ULD moves · last hour” was cut); toggle rows outlined instead of grey-filled. Audit Trail avatar initials 10.5 → 11px (smallest-text rule).
- 28 Oct 2026 · Side drawers, per feedback: the facts strip under the title is removed from every drawer (ULD list, alert, flight, audit evidence) — the header is the title only. “Open in Registry” moved from the filter bar to the header as the primary button beside close (UI.drill `action:{label, run}`). Scroll fix: the sticky filter bar sat 4px below the sheet top (top −16px vs 20px padding), so rows showed above the filters while scrolling; filter bar and column headers now stick flush.
- 28 Oct 2026 · Drawer alignment: close button 34px to match the header action (was 28px next to a 34px button), both centred on the title. Drawer filter bar stays on one row — search a little wider, the selects share the rest evenly, so Under repair’s 6th filter (Condition) no longer wraps; long labels end in … when Clear appears.
- 28 Oct 2026 · Drawer header: the header button inherited .abtn's 12px bottom margin and sat 6px above the title and close; margin removed and the header padded evenly (17px top and bottom), so title, button and close share one centre line.
- 28 Oct 2026 · Tables (all): header band is now the primary colour (--btn-pri, follows the colour theme) with bold white text — sort arrows, header buttons and the select-all checkbox follow; replaces the light grey band. Rule lives in css/v2.css next to the old one.
- 28 Oct 2026 · Checkboxes (all, css/v2.css): one drawn checkbox — default 16px white box with a grey 1.5px border and 5px corners; hover primary border + soft ring; checked primary fill with a white tick (pops in); indeterminate white dash; keyboard focus ring; disabled dimmed. On the primary table header it reverses (white outline, white fill + primary tick). Menu switches (.tsw) keep their switch look. Registry “N selected” count in the UI face (was mono).
- 28 Oct 2026 · Top bar v3 (css/v2.css): 60px bar (was 54), no hairline dividers, 40px controls throughout — rounded menu button; gradient brand tile with a soft glow, 15px name; breadcrumb with roomier hover targets; search as a soft-filled 40px field with a visible edge, white + primary ring while typing; bell framed with the count as a red pill on its corner; clock, date and IST/UTC in one pill (active zone as a raised white chip); gradient avatar with a ring; page controls in the bar (Map Queue) at 36px. ≤1366px shows the avatar only. Re-audit: 32 pages × Day/Night clean.
- 28 Oct 2026 · Top bar v4 (user's reference): solid primary menu block (60px, full height); brand with a solid primary tile and a full-height divider after it; right side in the order clock · search · alerts · profile as grey-filled 40px tiles with no borders. Clock reads hh:mm:ss and ticks every second (js/shell.js; the date moved to the clock's tooltip), IST/UTC in a white inset switch with the active zone tinted. Search is an icon tile that opens into a 320px field on click or “/”. Profile is a grey pill with a solid square avatar and the name. Audit: clean except the checker's field-edge rule on the collapsed search tile, which is now an icon button like the bell (accepted).
- 28 Oct 2026 · Side menu overlap fix: the menu panel still started at 54px under the new 60px bar and covered its bottom edge. Header height is now one token (--top-h:60px in tokens.css) read by the #app grid, the menu panel and the 14 full-height page layouts (they were also 6px too tall). Brand tagline hidden at every width so the brand stays one line.
- 28 Oct 2026 · Profile menu v2 + theme colours: header card with a square gradient avatar; font size as one segmented track; theme colours as rounded squares — Solid: Blue (default), Magenta, Orange, Purple, Pink, Red · Gradient: Ocean, Copper, Dusk, Twilight, Amber — plus a custom colour picker (live preview while dragging, hex shown, remembered). Non-blue colours derive the whole accent family in js/shell.js per Light/Dark (buttons and accent text darkened/lightened only as far as needed for 4.5:1); the chosen colour or gradient also paints the menu block, brand tile and avatars (--pri-grad). Blue keeps the original tokens. The old Forest/Teal/Petrol/Slate options are replaced; a saved old choice falls back to Blue. Header IST/UTC active chip uses the readable accent in Dark.
- 28 Oct 2026 · Gradient themes fix: gradients only reached the menu block, brand tile and avatar — buttons and table headers stayed one flat colour, so a gradient theme looked solid. Primary buttons (135°), table headers (top-to-bottom per cell, so the band is seamless) and avatars now use the theme gradient; js/shell.js sets --pri-g1/--pri-g2 with each end darkened only as far as white text needs (Amber's yellow end becomes a deep gold). Solid themes get two equal stops; Blue is unchanged.
- 28 Oct 2026 · Gradient themes, part 2: icon tiles on every page (alert/approval/audit/flight/transfer/reconciliation/report tiles, ULD type tile, Admin header tiles), the Dashboard Alerts/Tasks switch, transfer step numbers and Vision kbd keys now take the theme gradient (logo tiles and status-coloured tiles keep their fill). Accent magnitude bars run g1→g2; Dashboard “Most common damage” bars used the Assigned data colour (--f-asg) and now follow the theme. Gradient stops for white-text surfaces fitted to 3:1 (bold UI text) with a soft text shadow so the gradient stays visible (Amber kept its gold end). Data colours (Assigned blue, status colours) do not change with the theme.
- 28 Oct 2026 · Dashboard alert side panel redesigned to the Alerts page pattern: facts strip (ULD id + location, then Alert ID · Raised · Routed to), What happened as a white note with an info icon (+ urgency chip), Response time as a vertical Raised → Acknowledged → Resolved stepper with live left/overdue time (targets sentence kept as a note), The ULD now card (allocatable verdict, state chips, Type/Location/Flight/Owner/Operator/Held by rows). Right column unboxed with a divider; Fix-and-close rows white with an edge and accent hover. Same actions and handlers (acknowledge, resolve/confirm/reject, open in Alerts, assign/escalate/waive).
- 28 Oct 2026 · Contrast fix (white on status fills): new solid tones in tokens.css (--ok-s #23863F, --p1-s #D63343, --p2-s #C2410C, --p3-s #0077B6, --idle-s #6B7080, --gap-s #6550E0; each ≥4.5:1 with white). Used for done-step ticks (Dashboard panel, Alerts, Workshop), Register checks and step numbers, inspection Pass/Defect/N-A and check numbers, ULD verdict icons, camera dots, flight check badges, all red count badges, Map priority markers, pins and legend keys. Accent-filled icons with white text use the button colour. Bright tones stay for bars, dots, edges and charts. Page scan (32 pages × Light/Dark): 0 white-on-fill elements under 3:1.
- 28 Oct 2026 · Dashboard restructured to the reference: KPI strip · ULD by zone (70 %) + Idle stock ageing (30 %) · Needs attention full width as a horizontal slider (three cards in view; mouse drag, trackpad / shift-wheel, ‹ › buttons; a drag never fires a card button; the 10 s refresh keeps the slider position, a new filter starts at the first card; type filter and Alerts/Tasks in the header) · Ownership & custody / Reconciliation / Maintenance a third each (30-column grid; Maintenance stages wrap 4+3 and its two panels stack). ULD by zone is now vertical bars: light full-height track per place, theme-coloured bar = how full (left 0–100, right %), ULD count on top, single legend + Free positions; the status split moved to the tooltip; click opens the place's ULDs (bay names still open the flight). Idle stock ageing: each bar on a track tinted in its own colour, value on top; over-48 h shown by the amber/red tints and the tooltip note. ≤1300px: zone and ageing full width, two cards in the slider.
- 28 Oct 2026 · ULD by zone data fix: bar height is now the total ULDs in the place (was occupancy %), one count axis (ULDs) with headroom for the label, right % axis and Free-positions key removed. Tooltip always lists Under repair · Assigned · Unassigned · Missing with count and share (0 included; inbound units only on a bay), plus the positions meter and over-capacity notes.
- 28 Oct 2026 · Dashboard charts hover: the axis band behind the hovered column was the same tint as the bar track, so the column vanished into it. Band removed (ULD by zone, Idle stock ageing); the hovered column's own track deepens a step instead (primary at 20 % / the bar's colour less lightened), other tracks stay as they are.
- 28 Oct 2026 · Needs attention slider: cards narrower — four in view on wide screens (>1500px), three ≤1500px, two ≤1100px, one with a peek of the next ≤700px; checked at 1920/1440/1280/1024/640 with no page overflow.
- 28 Oct 2026 · ULD by zone legend removed (one series, the title names it). Needs attention slider shows no scrollbar; still moves by mouse drag, swipe / trackpad and the ‹ › buttons.
- 28 Oct 2026 · ULD by zone: the ◐ manual-capture mark is gone from the zone names under the bars (T2 BBA, Apron West read cleanly; Apron West no longer wraps). Which places are on manual capture is now spelled out on the Location source line (“Manual capture: T2 BBA, Apron West”) and stays in the tooltip.
- 28 Oct 2026 · Ownership & custody restyled like ULD by zone: one theme-coloured bar per owner / custodian / type = its total ULDs on a light full-height track, count on top, ULDs axis, no legend; hover lists Under repair · Assigned · Unassigned · In flight · Missing with count and share (0 included), no band behind the column (its track deepens); click opens that group's ULDs. The chart re-measures once the row is laid out so it fills the card. A/B variant B keeps its horizontal bars.
- 28 Oct 2026 · Needs attention: Severity dropdown in the header (Severity: all / Critical / High / Medium, with counts) beside the alert-type filter; each dropdown counts what it would show with the other applied; alerts only (hidden on Tasks); a change starts the slider at the first card; the empty message names the filters.
- 28 Oct 2026 · ULD list side panel (INV.openList — chart bars, KPI cards, Map Core KPIs): (1) status chips above the list — All · Under repair · Assigned · Unassigned · (In flight) · Missing — the same split and numbers as the chart tooltips; one click filters, counts follow the other filters; hidden when the list is one group already. (2) Breakdown: new By status column; a column with a single value (the place or owner you clicked) and its summary card are left out, the grid takes the remaining 2–3 columns. (3) When every ULD is in the same place the Location column is dropped; its notes (Not seen, for EK 501) move under the status.
- 28 Oct 2026 · Chart tooltips (all ECharts pages, js/charts.js place()): the card was positioned on fractional pixels (y = pointer − half its height), so its text rendered blurred; the position is now rounded to whole pixels on the page.
- 28 Oct 2026 · Dashboard bar charts (ULD by zone, Idle stock ageing, Ownership & custody): value-axis numbers and the ULDs axis name now use the same face as the category names under the bars (12px, 600, ink-2) — were light grey 400.
- 28 Oct 2026 · Dropdown open state, global (js/ui.js + css/v2.css): every single-choice select opens a designed list instead of the browser's — rounded panel with soft shadow, 36px rows, hover tint, chosen option in the accent colour with a tick, disabled options greyed, optgroup headers; opens under the field (above when there is no room), at least field-wide, scrolls when long; keyboard ↑ ↓ Home End, Enter/Space, Esc, Tab, type-ahead; closes on outside click, scroll or resize. The native select keeps the value and fires input/change as before, so every page's handlers are unchanged. Touch keeps the platform picker; add .no-cs to opt a select out.
- 28 Oct 2026 · ULD list side panel filters: the status chips became a Status dropdown (Under repair · Assigned · Unassigned · In flight · Missing, chart order, same counts as the chart tooltips; Breakdown › By status rows set it). The raw status filter is now “Ops status” with readable values (In flight, In transit) so it no longer clashes with Status (its “Assigned” is the narrower ops value). Unfiltered dropdowns show just their name (Status, Type, Owner, Location, Ops status, Condition) so all six fit on one row; a chosen filter shows its value + count highlighted, with Clear.
- 28 Oct 2026 · ULD by zone, other levels checked: By terminal / area (5 areas, totals 438 = on the ground) and By stand / aircraft (bays incl. inbound units, listed separately in the tooltip) read correctly; the zone-type filter shows only in By zone. Fix: bay labels broke after “Bay” — now “Bay 58” over “AI 131 +1” and “Apron East” over “open”.
- 28 Oct 2026 · Side panel filters reworked for UX — one filter per question: Status · Location · Owner · Type. Status is the chart groups with their detail nested under each (Under repair › Unserviceable / Quarantine; Assigned › Built-up / not built up yet / Loaded; Unassigned › Available / In transit), so the separate Ops status and Condition filters (same thing at another depth, with a clashing “Assigned”) are folded into it — a group or a single detail can be picked, no information lost. Detail options are indented in the dropdown list; the no-filter entry reads “All statuses / locations / owners / types”. Owner and Type options are named (AI · Air India, AKE · LD3 container). Filters with one value still hide.
- 29 Oct 2026 · Dashboard UI review fixes (data and clicks unchanged): ULD by zone labels fit their column — a name wider than its column splits onto two lines ("Cargo / Store"), 11.5px where columns are narrow, tilted 40° on a phone (redrawn when a resize crosses that mode); Idle stock ageing tracks are one neutral grey (a coloured track read as data — the empty "> 7 d" looked full); Reconciliation: accuracy gets a match meter, open · oldest · waived become three figures, row meanings wrap, rows share the card height so the third-width row has no empty block; Maintenance stage names wrap ("Parts / approval", "Awaiting RTS") instead of "…"; headline figures stay on one row down to 900px (then Total over 3 + 3, 2 + 2 + 2 on a phone); phone: card titles sit above their controls, the Repair SLA legend goes under the ring, and the top bar drops the trail, console name and clock so menu, search, alerts and profile stay on screen. 97.7% stays amber — it is the 95–98 % warning band.
- 29 Oct 2026 · Dashboard UX + phone (data and clicks unchanged): a red "N critical" button beside the page title counts the open Critical alerts (same set Needs attention shows) — a click filters Needs attention to Severity: Critical and scrolls to it, a second click shows all again (pressed state = solid red); the slider header shows where you are, "1–3 of 38", updated on drag, arrows and resize. Phone: ULD by zone turns on its side (one row per place, names on the left, count at the bar end; redrawn when a resize crosses the mode); Idle stock ageing shows every bucket label; Maintenance stages three to a row; alert cards stay inside their slot (grid column capped — the badge was cut off), the place ends in "…", the note is exactly two lines; the alert side panel's facts wrap.
- 29 Oct 2026 · ULD by zone and Ownership & custody: the "ULDs" axis title is gone (the card title and tooltips say what is counted); the top margin of these two and Idle stock ageing drops 30 → 16px so the three plots line up.
- 29 Oct 2026 · Removed the "N critical" button beside the page title (button, its count and click, styles) at the user's request; the slider position counter stays.
- 29 Oct 2026 · Chart tooltips sometimes blurred (all ECharts charts, js/charts.js): they slid 0.18 s between positions (a moving GPU layer could settle on a part pixel) and were rounded to whole CSS pixels, which are not whole screen pixels at 125 % / 150 % display scaling or with the text-size zoom. Now no slide (it jumps to the bar) and the position snaps to the smallest CSS step that is whole on screen (125 % → 4 px, 150 % → 2 px, 100 % → 1 px). Measured on screen: whole pixels at 1×, 1.25× and 1.5×.
- 29 Oct 2026 · Idle stock ageing redrawn as an area line (user reference): one point per age bucket (< 6 h … > 7 d) on the theme colour (follows solid and gradient themes), white ring markers, a soft fill fading to the baseline (stronger at night), dashed grid both ways, the count over each point; hover anywhere in a column shows the same tooltip (share of available ULDs, Over the 48 h dwell limit note from 2–3 d), click anywhere in a column opens that bucket's ULDs (empty buckets do nothing). Same data. Checked 1440 / 1024 / 390, day / night, blue / dusk gradient; click on 2–3 d opens 15 ULDs = the point.
- 29 Oct 2026 · Dashboard chart tooltips, one layout (Charts.tip o.total; other pages unchanged): title · "Total ULD" with the count (shaded row, bold) · the breakdown, each row number then % · then the extras under a hairline (positions meter, flight / zone detail, warnings) · click hint. ULD by zone / terminal / stand, Ownership & custody (the filler "Owner / Custodian / Type" line removed) and Idle stock ageing (row: of the N available ULDs, count, %).
- 29 Oct 2026 · Tooltips made self-explanatory: a small heading over each breakdown ("By status" on ULD by zone / terminal / stand and Ownership & custody; "Where they are" on Idle stock ageing); the fullness line reads "24 of 24 positions used · 100%" (was "100% of 24 positions"), exactly full says "Full · no free positions". Idle stock ageing: title "Idle for 6–24 h", under the total "45% of all 234 idle ULDs", breakdown = the zones they sit in (top 4 + Other zones, count and share of the bucket; rows add up to the total), empty bucket says "None right now" without the dwell-limit warning. Fullness still counts Missing ULDs at their last-seen place (pending the user's decision).
- 29 Oct 2026 · Repair SLA showed 45 of 45 Over SLA in a long-open tab (js/persist.js): the tab saves work orders with fixed times on every page exit, while the seed is built relative to now, so untouched seeded orders aged in real time past 48 h. On restore, a work order identical to its seed apart from its times now takes today's seed (On track 21 · Due within 12 h 14 · Over SLA 10 again); an order someone changed this session keeps its saved, real times. Tested: session aged 20 h → 21 / 14 / 10 on the dashboard and 10 over SLA on Workshop; a hand-edited order kept its stage and times.
- 29 Oct 2026 · Dashboard chart look applied to every other module with charts. Shared helpers in js/charts.js (Charts.pri / dash / lbl / grad / area / cross): theme-gradient bars, theme area line (gradient line, soft fill to the baseline, white-filled points), dashed grid, labels in the category face, a dashed crosshair on lines. Colours that carry a meaning (ok / overdue / under repair / no-frames red / amber cameras) stay flat. Tooltips use the Dashboard card (title · total · breakdown number then %):
  - Camera & Model Health: OCR / damage accuracy as area lines with the 7 daily points ("Accuracy 98.3% · 0.3 points above the 98 % baseline"); reads per hour as gradient bars ("Reads 0 · normal 18 an hour · No frames this hour").
  - Reconciliation · Trend 24 h: Observed as the area line, Expected dashed; tooltip "Total ULD observed 395 · 3 fewer than the record expects · Expected 398 100% · Observed 395 99%".
  - Reports: report charts (panel and full view) — stacked bars show Total and each part with its share; single-series charts show the series and its value; headline-figure sparklines and the panel figure chart show the figure, the change since the start of the period (a % figure changes in points) and the target.
  - KPI tiles (Dashboard, Inventory): Title · Total ULD · Breakdown, each row number then its share of the tile ("<1%" for a small non-zero share; "Whole fleet" for the Total tile).
  Data, counts and clicks unchanged.
- 29 Oct 2026 · Reports charts rebuilt as the Dashboard bar chart (the first pass only restyled colours and tooltips, so they still looked old): a light full-length track behind every bar (deepens on hover, no fading of the other bars), theme gradient fill, 16 px rows / 44 % columns, rounded ends, the value at the end of each bar (the bar's total when stacked), no legend for a single series, rows on their side get 34 px each so labels never squeeze. Values written the way people read them: ₹19,900 (was 19900), 98.8% / 99.0% with the same decimals, 1,234. Line reports with up to 12 points show every point and its value. Checked: all 9 report charts in the side panel (day + night), the full report view, phone 390 px — tooltips correct, no console errors. Data unchanged.
- 29 Oct 2026 · Count badges are true circles with the number centred (css/v2.css, css/mobile.css): the bell (notification) badge, side-menu counts, profile-menu count, close-button counts and the mobile tab badge. Width = height (20 px; 16 px on close buttons, 19 px on the mobile tabs), 2 px side padding so 1–2 digits fit inside the circle (3+ digits grow into a short pill), tabular figures, line-height 1, no letter-spacing. Measured: every badge 20 × 20 px, digits centred left–right (3.2 px each side on 2 digits), checked zoomed in day and night.
- 29 Oct 2026 · **Dashboard V2 — customisable dashboard** (new page pages/dashboard_V2.html, side menu "Dashboard V2" under Dashboard, shown to every role that sees the Dashboard; the original Dashboard is unchanged). Files: js/pages/dashboard-v2.js (layout), js/pages/dashboard-v2-widgets.js (widget catalogue), css/pages/dashboard-v2.css.
  - Default = today's Dashboard (Live inventory · ULD by zone ⅔ + Idle stock ageing ⅓ · Needs attention · Ownership / Reconciliation / Maintenance ⅓ each). Same data and drawing code (js/pages/dashboard.js); V2 only arranges the cards.
  - **Customise** (header) → edit mode: a sticky bar (+ Add widget · Reset to default · Cancel · Save); each card gets a dashed outline, its content is not clickable, and a toolbar: ⠿ drag handle · name · ← ↑ ↓ → · width (Full · Wide ⅔ · Half · Narrow ⅓) · ⚙ settings (configurable widgets) · ✕ hide.
  - Layout = rows on a 12-column grid: a row takes cards until the next does not fit; the last card in a row stretches to fill it (no holes; tagged "fills row" when it is wider than chosen). 1300–900 px: two columns (Full / Wide = both columns); under 900 px: one column, edit = up / down / hide only.
  - Drag by the handle: the other cards make room live. Keyboard: every move is a button, focus stays on the moved card.
  - Save keeps the layout per user (browser storage, key uld.dash2.<user>); Cancel restores what was there; Reset (confirm popup) restores the default — Save to keep it. Max 16 cards.
  - + Add widget popup (title only): hidden Dashboard sections, then new widgets — This shift · Next departures (table, primary header, left-edge state when ULDs are not loaded in time) · Vision Review queue · Camera health · Inspections due · Headline figure (OCR accuracy / damage precision 7 d, ULDs observed 24 h; can be added more than once) · Status tile (status + area; more than once). A widget is offered only if the role can open the screen it leads to. New widgets land at the top and pulse once.
  - Every widget reads existing data only and opens the existing screens (ULD list sheet, flight sheet, Vision Review, Camera & Model Health, Inspections, Reconciliation). Counts match the nav badges (Vision 23, Inspections 28).
  - Checked: default layout, move ← ↑ ↓ →, width, hide, drag, add all 7 widgets with settings, Save → reload keeps it, Cancel, Reset, day / night, phone 390 px (no sideways scroll); no console errors; full audit 64 pages · 0 issues.
- 29 Oct 2026 · Dashboard V2: **Customise** moved out of the Live / Updated / Pause pill to stand beside it, as a primary button (theme fill, white text, 32 px like the pill, hover / pressed / focus states). On a phone it drops to its own line under the pill. Hidden while customising, back on Save / Cancel.
- 29 Oct 2026 · **Dashboard V2 is now the Dashboard.** pages/dashboard.html = the customisable dashboard (was dashboard_V2.html; title, crumb and menu "Dashboard"); the fixed one moved to pages/dashboard_old.html (title, heading, crumb and menu "Dashboard (old)", data-page dashboard-old), listed under Dashboard for every role that sees it. Every existing link to dashboard.html (Home crumb, logo, other pages) now opens the customisable one. Saved layouts are unaffected (same storage key). Checked: both pages load with no console errors, the right menu item is active, the dashboard alert-actions regression passes, full audit clean.
- 29 Oct 2026 · Dashboard (old) removed from the side menu (js/nav-config.js item and the role-menu addition taken out). pages/dashboard_old.html is kept unchanged as the only backup of the fixed dashboard and still opens by URL (no menu item is highlighted there). Checked: menu shows Dashboard only; dashboard, dashboard_old and flights load with no console errors.
- 29 Oct 2026 · Breadcrumb: "Home" is the Dashboard, so on the Dashboard the crumb is just "Dashboard" (js/shell.js); every other page keeps "Home › …" as the way back. The Home click handler now skips pages without the button (first version threw on the Dashboard — caught in the check, fixed). Checked: Dashboard / Dashboard (old) / Flights / User Management crumbs, no console errors, dashboard alert-actions regression and the customise test pass.
- 29 Oct 2026 · Breadcrumb's first item renamed "Home" → "Dashboard" (same link, tooltip "Go to the Dashboard"), in the page crumb and the live crumb of inner views (js/shell.js, one shared HOME string). On the Dashboard itself it is just "Dashboard". Checked all 33 pages + inner views (ULD 360°, one camera, report full view, reconciliation trend, workshop, alerts): every crumb starts with Dashboard, none says Home, none repeats Dashboard; clicking it opens the Dashboard; no console errors. The mobile app's Home tab is not a breadcrumb and is unchanged.
- 29 Oct 2026 · New file UI_Standard.md (root): the product-neutral UI standard for reuse in other products — principles, colour (day / night), all 7 status colours (solid · ink · tint · strong · flow), category colours, theme rules + generator, type scale, spacing, grid and breakpoints, radius and shadows, app shell (top bar, side menu, page header, breadcrumb), buttons, cards, tables, chips and badges, forms and controls, meters, charts and tooltip card, overlays, states, icons, motion, responsive, accessibility, writing rules, review checklist, and a copy-paste token sheet + component CSS. Values measured from the running product in day and night (29 Oct 2026); two items not yet in the product (loading skeleton, invalid-field ring) are marked as new-product standards.
- 30 Oct 2026 · Dashboard · Add widget review fixes (js/pages/dashboard-v2-widgets.js, js/pages/dashboard-v2.js, css/pages/dashboard-v2.css). Every widget now matches the screen it opens:
  - **Camera health:** counts cameras the way Camera & Model Health does (switched-off left out, restored = online); its first figure is now "Coverage uptime 7 d" with the same value (99.67%), not a separate 98.9% "Coverage". Each figure and row opens that filter or camera (?view=zones · ?f=Offline / Degraded / manual · ?id=).
  - **Status tile:** In flight is always for all areas (units in the air have no area). In the settings popup, Area is greyed out with "In the air — not in any area". Total ULD shows "Whole fleet", or for one area "n% of the 620 ULD fleet" (no more "100% of …").
  - **Next departures:** the red / amber row rule is removed; the product has no departure-readiness rule.
  - **Vision Review queue · Inspections due:** row dots use the category colours of those screens. Each row opens its type (?kind=…). Every figure tile is clickable (Oldest, Urgent, Due soon / late too).
  - **Headline figure:**
    - each figure can be added once ("· on the dashboard" in the list; the card shows "All on the dashboard" when none are left);
    - figures are offered only to roles that can open their screen;
    - the ULDs observed scale shows whole numbers (380–460).
  - **This shift:** offered only to roles that can open Alerts.
  - **Buttons:** Save (edit bar) and Add / Apply (settings popup) are primary-coloured; the style applied only inside card headers before.
  - **Catalogue cards:** the 3 px coloured left edge is removed (that edge is kept for states).
  - **Checks:** all numbers checked against Vision Review, Inspections and Camera & Model Health in the browser; full audit 64 pages 0 issues; dashboard regression passes; no console errors.
- 30 Oct 2026 · Dashboard · three new widgets in + Add widget (js/pages/dashboard-v2-widgets.js, descriptions + role gating in js/pages/dashboard-v2.js). Each counts the way its own screen does and opens it on the matching filter:
  - **Approvals waiting** (Approvals role):
    - waiting · overdue · next due, against the inbox's 2 h target;
    - one row per kind (repair cost, write-off & retirement, damage override, inventory adjustment) with Approvals' category colours;
    - opens admin/approvals.html?kind=….
  - **Transfers & custody** (Transfers role):
    - waiting for acceptance · disputed · custody mismatch;
    - the 4 oldest open transfers, disputed first (Transfers' order), red when waiting over 2 h (Transfers' rule);
    - opens transfers.html?f=… / ?id=…, and custody mismatch opens alerts.html?cat=custody.
    - pages/dashboard.html now loads data/transfers.js (before js/persist.js, as on the Transfers page) so the counts are real.
  - **Missing ULDs** (Registry role, FR-044 / FR-060):
    - missing · longest missing · open Missing alerts;
    - the units, longest first, with last-seen place and custodian;
    - opens ULD 360°, uld-list.html?v=missing and alerts.html?cat=missing.
  - **Checked against the screens:**
    - Approvals 4 (1 overdue);
    - Transfers 4 waiting / 2 disputed / 1 mismatch;
    - Registry Missing 2;
    - Alerts Missing 3.
  - **Also checked:** full audit 64 pages 0 issues, dashboard regression passes, no console errors.
  - **Kept as they were (user's decision):** the core sections stay hideable, and the catalogue cards keep their one-line descriptions.
- 30 Oct 2026 · Dashboard · Status tile gets an **Owner** setting (FRD §4: Airline / ULD Owner — view owned fleet). Its settings popup now asks Status · Area · Owner (All owners, or one airline as "EK · Emirates").
  - The tile title follows the setting (e.g. "Missing · AI", "Total ULD · EK · Terminal 2").
  - A status shows its share of that owner's units ("1 · 0.7% of 140 AI ULDs").
  - Total shows "Whole EK fleet", or its share of it for one area.
  - Clicking opens the same filtered list.
  - Tiles saved before keep showing all owners. It only filters the tile; no data changes.
  - Checked against the Registry filtered by owner (EK 92 units, 30 in flight); full audit 64 pages 0 issues; no console errors.
- 30 Oct 2026 · Dashboard widgets · UX pass with every widget on the page (1440 day / night, 1024, 390):
  - **This shift:** the "Since 06:00 IST" sub-line moved into the title ("This shift · since 06:00 IST"), following the no-sub-line rule.
  - **Status tile:** the 3 px coloured left edge is replaced by a status dot before the caption, as on the Live inventory tiles; the left edge stays for states only.
  - **Headline figure chart:** the last date was cut at the card edge ("30 Oc"); the chart's right margin is now 22 px. ECharts 5.4.3 has no alignMaxLabel.
  - **Next departures:** the flight number no longer wraps on a phone.
  - **Checks:** no horizontal overflow at any width; no console errors; full audit 64 pages 0 issues.
- 30 Oct 2026 · **Fix:** clicking a column of the Ownership & custody chart (By owner / custodian / type) opened nothing. The click handler built the panel title from an undefined variable (`by`), so it threw before the side panel opened. It now uses the "By" label ("Owner AI · Air India") (js/pages/dashboard.js, ownBars). This fixes the Dashboard and Dashboard (old), which share the file. Checked with real mouse clicks for all three options on both pages: the panel opens with the right list, no console errors.
- 30 Oct 2026 · Dashboard · **This shift** widget hidden for now (not in the FRD; an operational extra for handover). It is marked `off:true` in js/pages/dashboard-v2-widgets.js and filtered out in js/pages/dashboard-v2.js: it is not offered in + Add widget, and is dropped from saved layouts. The code is kept, so it can come back.
- 30 Oct 2026 · **Fix (global):** the verdict icon in the side panel (Allocatable ✓ · Not allocatable 🔒 · In use ↻) was invisible: contrast 1.1–1.2 in day.
  - **Cause:** v2.css fills the icon tile with the solid status colour (!important), but the side panel coloured the icon in the same status ink.
  - **Fix:** the icon on a solid status tile is now white (`--on-solid`; svg uses currentColor) for every `.iverdict` state (v2.css, next to the solid-fill rules). It applies wherever the verdict card is used.
  - **Checked:** a scan of every small icon on all 33 pages plus open drawers, ULD 360°, flight panel and alerts, in day and night, now finds no icon below 2:1 against its background. The remaining flags were checked by hand: a sort arrow and a button icon on gradient fills, and the deliberate faint "no access" dot. Verdict cards checked visually in day and night; full audit 64 pages 0 issues.

### Tab component — track #F4F6F9, no border (2 Nov 2026)
- Every tab row and segmented switch (`.tabs`, `.seg`, `.rtabs`, Dashboard `.ch .seg`): day track token `--seg-track` changed #EBEEF3 → **#F4F6F9** (css/tokens.css); the 1px inset hairline border is removed (css/v2.css segmented switch v2.1 rule → `box-shadow:none; border:0`). Selected tab keeps its white lifted pill. Night keeps its own track colour, also without the border.

### Active tab — primary fill, no border/shadow (2 Nov 2026)
- Selected tab / pressed segment (`.tab[aria-selected]`, `.seg .fbtn|.zbtn[aria-pressed]`, `.rtab.on`, Dashboard `.ch .seg`): background `--btn-pri` (primary, follows the theme), text `--btn-pri-ink` (white); box-shadow and border removed. Its count badge becomes white text on a 22% white chip so it reads on the blue. css/v2.css segmented switch v2.1 rule.

### Header search — fixed, themed results, suggestions (2 Nov 2026)
- **Bug:** result rows used class `.sr`, which worklist.css defines as screen-reader-only (1 px, clipped). On every page that loads worklist.css (Alerts, Audit log, CV health, all Admin pages…) the results collapsed to 19 px and could not be read or clicked. Rows are now `.sres` inside `.pop.srch` (js/shell.js, css/v2.css; old `.pop .sr` rules removed from components.css).
- **Results UI:** 480 px panel; each row = primary icon tile (ULD / flight / work order / alert / approval / transfer / audit / owner / zone) · ID in fixed column so IDs line up · detail · status chip or count chip. Section headers with the count on the right. Hover and keyboard highlight = 3 px primary left edge. "See all N in the ULD Registry →" when more than 8 ULDs match (uld-list.html?q=).
- **Keyboard:** ↑ ↓ move through results, Enter opens the highlighted one (or the first).
- **Owners & zones:** typing an owner name/code or a zone name shows them; click opens the Registry filtered (?owner= / ?zone=) with the ULD count.
- **No match → suggestions instead of "no result":** "Did you mean" lists the closest ULDs, flights and records — OCR look-alikes first (O/0, I/1, S/5, B/8, Z/2, G/6), else IDs one or two keystrokes away; only the closest tier is shown. If nothing is close, "Try" chips with real example IDs/names fill the box and search.
- Search data and matching rules for exact hits are unchanged.

### ULD 360° — Alerts tab card redesigned (2 Nov 2026)
- Old `.alertcard` (grey fill, orange left border, "→ ULD Control" line, ⏱ emoji, outline button, mono SLA text) replaced by `.u2-al`, the same anatomy as the Alerts worklist card: white panel with hairline edge · primary icon tile by alert category · type · severity chip · "22 min ago" → body text → urgent fact in an amber panel with a clock icon → three number columns (To resolve / To acknowledge / Overdue · Target · Raised, overdue red, <15 min amber) → footer: routed-to team · ✓ acknowledged by / Not acknowledged · primary "Handle in Alerts →".
- Cards sit in a grid (min 420 px), so several alerts line up. Same data and link (alerts.html?id=); js/pages/uld-detail.js `alerts()`, css/pages/uld-detail.css.

### Default primary colour → green #2E7D26 (2 Nov 2026)
- css/tokens.css base tokens (day + night) now green: day `--accent`/`--btn-pri` #2E7D26 (hover #286E21, active #24621E, dim #EAF2E9, secondary bg #F2F7F2); night `--btn-pri` #2E7D26, `--accent` #4F9249 (lifted to 4.5:1 on the dark panel), secondary ink #97BE93. Values come from the same contrast rules js/shell.js uses for colour themes. `--sel` tints follow.
- js/shell.js: new "Green" theme first in the picker and marked (default); default theme 'green' (= tokens.css as designed); Blue stays selectable and is now computed like the other themes; custom-colour fallback #2E7D26. js/mobile.js: default check updated.
- Unchanged on purpose: `--f-asg` (Assigned in charts) stays brand blue — it is a data colour, fixed so a theme never repaints it. A user who had picked a theme before keeps it.

### Dashboard charts — bars split by status, with legends (2 Nov 2026)
- **ULD by zone** and **Ownership & custody**: each bar is now stacked by the Live inventory status groups (Under repair · Assigned · Unassigned · In flight · Missing — same names, colours and order as the KPI tiles), 1 px card-coloured gap between segments, only the top end rounded (4 px); the total stays as the label on top. The single primary-colour bar and its full-height track are gone. Legend under each chart (ULD by zone: ground statuses only, "Missing (last seen here)"; In flight shows as "Inbound to the bay" in the stand view). Hover: grey column band + the existing By-status tooltip. Click a segment → that status's ULDs for the place/owner (was: all ULDs of the column).
- **Idle stock ageing**: area line → bars like the other two. Every idle ULD has the same status (serviceable + available), so each bar is coloured by its ageing state: Under 24 h (green) · 1–2 days (yellow) · Over 48 h limit (orange) · Over 3 days (red), legend under the chart. Tooltip and click-through unchanged.
- Shared helper `statusBars()` in js/pages/dashboard.js; `#dw-lg` legend slot added to dashboard.html and dashboard_old.html; the CSS rule that hid the ULD by zone legend removed (css/pages/dashboard.css). Data unchanged.
- Follow-up (2 Nov 2026): status bars and Idle stock ageing bars have **square ends and no outline** — the 4 px top radius and the 1 px card-coloured border (which showed as a white rim round each bar) are removed (`statusBars()`, renderDwell).

### ULD status colours from the design (2 Nov 2026)
- New tokens in css/tokens.css: `--st-flight` #4C4C4C · `--st-repair` #C8202F · `--st-missing` #CC6100 · `--st-unasg` #23773A · `--st-asg` #1B7897 (day, exact design values). Night: same hues lifted to ≥ 3.6 : 1 on the dark panel — #737373 · #CF3B48 · #CC6100 · #35824A · #207B99.
- js/inventory.js: INV.LIVE (Live inventory tiles → dashboard KPI dots, ULD by zone / Ownership status bars and legends, Status tile widget), INV.BUCKETS and the tile breakdowns now use them. Sub-shades that are not one of the five (Held by a flag, In quarantine, Away from BOM) unchanged.
- Not changed: status chips (tinted chip system), `--f-asg` (flights load bars), Serviceable (`--ok`).

### Status colours v3 — "Status Colors Light.html" applied globally (2 Nov 2026)
- **Tokens** (css/tokens.css): nine families — charcoal · crimson · orange · forest · teal · ocean · amber · slate · violet — each with `--sc-<f>-bg` (50) · `-bgs` (100) · `-bd` (200) · `-tx` (700) · `-solid` (600) · `-chart`. Day = the file's light roles; night = the file's dark roles. `-chart` = **700 in day** (graphs, chart bars, dots), the file's dark solid at night.
- **Every existing status token now reads a family:** ok→forest · p1→crimson · p2→orange · p3→ocean · idle→slate · gap→violet · risk→amber (`--p*`, `--ink-*`, `--tint-*`, `--f-*`, `--r-*`, `--f-asg`, and the five Live inventory groups `--st-*`). Ageing "1–2 days" uses amber 500 (day) / 300 (night) so it never reads as the orange beside it.
- **ULD statuses → family** (js/render.js maps + data/master.js, editable in Administration › Statuses, picker now offers the nine families):
  Forest — Serviceable, Available, Released, Matched · Ocean — Assigned, Built-up, Loaded · Charcoal — In-flight · Teal — In-transit, Under repair (maintenance) · Crimson — Unserviceable, Quarantine, Unknown, Not seen, Duplicate identity, Custody mismatch · Orange — Missing, Awaiting inspection, WO open, Awaiting RTS · Amber — Unexpected, Misplaced, Dwell exceeded, Overdue return · Slate — Condemned, Empty, Retired, None · Violet — Damage suspected.
  Dashboard groups: Under repair crimson · Assigned ocean · Unassigned forest · In flight charcoal · Missing orange.
- **Badges · subtle** everywhere (css/v2.css): pill, family 100 fill + 700 text, no border, no dot (severity chips keep their dot); mobile chips the same (css/mobile.css).
- Known: at 700, crimson and orange are close (Under repair vs Missing in the status bars); the legend, tooltip and labels carry the difference.

### Chart tooltip: no stray blue (2 Nov 2026)
- Occupancy meter in chart tooltips ("39 of 52 positions used"): the under-90 % fill was `--f-asg` (Assigned ocean blue), so it read as a status. It is now neutral `--idle` (slate 700); over 90 % stays orange (`--p2`), over capacity crimson (`--p1`). `css/components.css` `.ct-mb i.ok`.
- Hover band behind the hovered column (`Charts.band()`): was the primary tint (`--accent-dim`), which matched the green "Unassigned" bars and showed blue on blue themes. It is now the neutral `--track` grey. `js/charts.js`.

### Chart hover popup: sharp text + the hovered status marked (3 Nov 2026)
- **Soft text fixed.** ECharts moved the tooltip with `translate3d` + `will-change:transform`, which put the card on its own GPU layer, so the text was drawn as a scaled bitmap and looked soft at 125 % / 150 % display scaling or a changed text size. `js/charts.js` now sets `echarts.env.transform3dSupported / transformSupported = false` (the tooltip is placed with left / top), and `.ctip-box` forces `will-change:auto; transform:none`. Hover hit-testing checked unchanged at 100 % and 125 % zoom.
- **Hovered segment marked.** ULD by zone and Ownership & custody tooltips now highlight the row of the status segment under the pointer (as the custodian chart already did).
- **Zero rows step back.** A status with 0 here shows in muted ink with a faded key, so the statuses present read first.

### Status colours v4 — updated "Status Colors Light.html" (3 Nov 2026)
Replaces v3. Same nine families, new values and new meanings from the file; graphs and charts use the **base** colour (step 500).
- **Tokens** (`css/tokens.css`, block "status colours v4"): per family `bg` 50 · `bgs` bg-strong (subtle badge fill) · `bd` border · `tx` text · `solid` · `on` (text on solid) · `chart` = base. Day = the file's light roles. The file has no dark roles, so night comes from the same scales: bg 950 · bgs 900 · bd 800 · tx 200 · solid 400 · chart = base (charcoal uses 300; its base #414F5A vanishes on the dark panel). The old ageing override `--f-risk` is gone (amber base now differs from orange).
- **Meanings (file)**: forest Serviceable / Available / Released / Matched · teal Assigned / Built-up / Loaded (in use), in progress · ocean In-flight / In-transit, P4 info · crimson Unserviceable / Quarantine / Duplicate identity (critical) · orange Missing / Misplaced / Unexpected / Overdue return / Dwell exceeded (wrong place or time) · amber Damage suspected / Awaiting inspection (pending inspection), Custody mismatch, severity Medium · violet WO open / Under repair / Awaiting RTS (maintenance) · slate Not seen / Unknown / None / Empty (unverified, no detection, neutral) · charcoal Condemned / Retired.
- **Changed from v3**: Assigned ocean→teal · In flight charcoal→ocean · Under repair (dashboard group + maintenance) crimson/teal→violet · Damage suspected violet→amber · Awaiting inspection orange→amber · WO open / Awaiting RTS orange→violet · Unknown, Not seen crimson→slate · Unexpected amber→orange · Misplaced / Dwell / Overdue amber→orange · Custody mismatch crimson→amber (red is for critical only, per the file) · Condemned / Retired slate→charcoal.
- **Tones**: p3 (Medium) blue→amber, per the file. Non-severity uses of p3 moved by meaning: "busy" / in-progress verdicts → teal; direction, geofence, tag, "from" filter, counts, admin/report accents → ocean. New tones `info` (ocean, P4) and `prog` (teal); p4 / Info now ocean (was green). `--gap` (data gap) → slate.
- **Files**: css/tokens.css · js/render.js (servCls/opsCls/maintCls/flagCls, priVar p4) · data/master.js (16 statuses) · js/pages/statuses.js (picker = file meanings) · js/pages/uld-list.js + css/v2.css (Under repair tab count violet; .sb/.chip info & prog) · css/components.css, console.css, mobile.css, pages/*.css (p3 by meaning) · audit-session / locations / map / statuses (info, prog tones).
- **Checks**: 64-page audit 0 errors · 0 overflow (only the known search / tab-track fill flags); dashboard action test passes; Dashboard, Registry and Statuses screenshots in day and night.
- **Known**: in the stacked bars, Assigned (teal) sits next to Unassigned (green) — ΔE 12 between the two bases (target 15); legend, tooltip and the hovered-row mark tell them apart. Forest, teal, orange and amber bases are under 3:1 on white, so chart bars always keep their count label and legend.
- **Update (3 Nov 2026, user):** Under repair is crimson red — the dashboard / Registry "Under repair" group (`--st-repair`), the Registry tab count (`p1`) and the maintenance value "Under repair" (render.js, master.js). WO open and Awaiting RTS stay violet.
- **Update (3 Nov 2026): leftover solid tones.** `--ok-s / --p1-s / --p2-s / --p3-s / --idle-s / --gap-s` (fills that carry white text or icons: map pins, verdict ticks, inspection chips) were old hex values outside the palette (e.g. the record-accuracy bar was #C2410C). They are now the file's solid shades: forest #076F40 · crimson #BC3942 · orange #9B4603 · amber 700 #8F6A00 (its solid is light yellow and needs dark text) · slate #65727F; new `--prog-s` teal #026876 (in-progress "busy" ticks) and `--info-s` ocean #226FB3. The dashboard record-accuracy bar is a chart mark, so it now uses the base colour (`--ok / --p2 / --p1`); the big number keeps the text shade.

### Dashboard KPI tiles: card hover (3 Nov 2026)
Live inventory KPI tiles now hover like the other cards (dashboard Alerts cards, queue cards): white tile, lift 3px, 1.5px primary edge and the soft primary glow; pressed settles to 1px with the edge; no movement under reduced motion. Was: white with a grey hairline, no lift. `css/pages/dashboard.css` (KPI tiles v2 block).
- **All pages (3 Nov 2026, user):** one shared rule at the end of `css/v2.css` gives every clickable KPI tile the same card hover — `.itile` (Alerts, Workshop, Reconciliation, Transfers, Flights, Approvals, Vision review, Inspection, Vision health, Audit session), `.kp` (Live inventory KPIs on the Dashboard and Map), the Dashboard maintenance stage cards (`.a-mnt .fz-st`) and the custom-dashboard tiles (`.dw-tile`). Tiles with nothing to open (`.none`) stay still; no movement under reduced motion. Reports figures, Admin overview cards and Map queue cards already used this hover. Checked on 8 pages: lift −3px with the brand edge, nothing clipped.

### Dashboard KPI hover breakdown by area (3 Nov 2026)
`js/inventory.js` (INV.render BREAK — also used by the Map KPI grid):
- **Assigned / Unassigned** break down by area instead of by state: MBA (T1-BMA, T2-BMA) · Parking Stand (APR-E, APR-W) · Cargo Buildup Area (CT-BU) · Staging Area (T2-STG). The four are always listed (0 included, dimmed); units in any other zone go in one "Other areas" row so the rows still add up to the tile. Was: Assigned / Built-up / Loaded and Ready to allocate / In transit / Held by a flag.
- **In flight**: Inbound (on a flight arriving at BOM) · Outbound (left BOM — on a departure or last seen at departure). Was: Inbound to BOM / Outbound from BOM / Away from BOM.
- Today: Assigned 131 = MBA 44 · Parking Stand 45 · Cargo Buildup 31 · Staging 6 · Other 5 (Cargo Gate Out). Unassigned 260 = MBA 0 · Parking Stand 48 · Cargo Buildup 0 · Staging 32 · Other 180 (Cargo ULD Storage 116, T1/T2 Breakdown 44, Cargo Breakdown 12, Cargo gates 8). In flight 182 = Inbound 57 · Outbound 125.
- **Update (3 Nov 2026, user): Unassigned shows all areas.** After the four named areas, every other zone holding unassigned units is its own row (full zone name, most first) instead of one "Other areas" row: Cargo ULD Storage 116 · T1 Baggage Breakdown 23 · T2 Baggage Breakdown 21 · Cargo Breakdown 12 · Cargo Gate Inbound 6 · Cargo Gate Outbound 2. Assigned keeps the "Other areas" row.

### Design system page — `pages/design_system.html` (3 Nov 2026)
A living design system, opened at `pages/design_system.html` (inside the app shell, so the real header and side menu are around it). Files: `pages/design_system.html`, `css/pages/design-system.css` (the documentation frame only — it never restyles a component), `js/pages/design-system.js`.
- **Always true to the app:** every example is the real component drawn by the app's own stylesheets; colour values are read from `css/tokens.css` at run time (swatches, the nine families, tone table, the full token list of every variable); the header and side menu are copies of the live shell (the header copy follows the real one); the Live inventory KPIs are `INV.render` on the real data; badges list every value in Administration › Statuses through `R.sb`; the family → status table is built from `R.servCls / opsCls / maintCls / flagCls` and `M.statuses`; the "HTML" under each example is taken from the example itself.
- **Contents:** Overview (principles, how to use) · Foundations: colour (surfaces & lines, text, primary, nine status families with all roles, tone tokens, do / don't), typography (scale, mono rule), spacing, radius, elevation, motion (timings, reduced motion), icons (`ICONS` + `R.pico`, click to copy the call), accessibility · Layout: app shell + breakpoints, header (labelled parts), side menu, page header & panels, item header · Components: buttons, tabs (`.tabs`, `.rtabs`, `.seg`), inputs (field, select, textarea, search & filter bar, filter chips, checkbox, radio, option card, toggle), badges & chips (every status, severity, tones, dots), tables + pagination, KPI tiles (`.itile`, live `.kp` with hover breakdown), cards (alert card, dashboard alert card, report figure, admin card), popups & overlays (live buttons for `UI.pop`, `UI.drill`, `UI.reason` normal + danger, `UI.toast`; chart / KPI tooltip), feedback (empty states, notes, verdicts, progress, timeline, facts strip, legend, avatar) · Data visualisation: two live charts (stacked by status, ageing) and the chart rules · Patterns (one badge per dimension, reason for change, AI suggestion, blocked not hidden, list → item, hover breakdown) · All tokens (249, filterable, click to copy).
- **Gaps recorded on the page:** no red error border on fields (errors are text only); no loading skeleton.
- **Frame-only fixes:** this page loads `reports.css` with the dashboard CSS, which no app page does — `reports.css`'s global `.kt` would push the KPI labels right, so `#ds-kpis .kp .kt` is reset. Under 760px each example scrolls inside its own frame; the page never scrolls sideways.
- **Checked:** no console errors; Day and Night screenshots of every section; 390px wide with no sideways scroll; popover, drawer, reason popups, toast, KPI hover tooltip, contents links and token filter all work.

### Reports — charts brought to the Dashboard standard (3 Nov 2026)
`js/pages/reports.js` (`draw()` and the report specs):
- **Bars:** no full-length primary-tint track behind each bar; square ends (radius 0), no outline or white gap between stacked segments; no primary glow on hover. Hover = the grey row / column band (`Charts.band()`) with the other bars stepping back (`Charts.lift()`), as on the Dashboard.
- **Colours with a meaning (no primary colour as data):** Inventory = `--st-unasg / --st-asg / --st-repair` · Dwell & ageing = the Dashboard ageing scale (green → amber → orange → crimson) with its key · Damage = ✦ Vision amber / Inspection slate (were two near-identical greys) · Vision accuracy = green, orange below 98 % with a key · Repair cost, Utilisation, Reconciliation "observed" = `--info` (ocean) for a plain measure (was the primary gradient). Alerts kept ok / p1.
- **Key:** under the chart (`.lgs`), as on the Dashboard, instead of ECharts dots at the top right; a report can give its own colour scale (`spec.lg`); a dashed line shows as a dashed key.
- **Lines:** every solid line uses the shared `Charts.area` look in its meaning colour; time axes show about six labels (Reconciliation's 24 hourly labels overlapped); side room so the first value label clears the axis.
- **Headline mini charts:** "no change" is neutral ocean (`--info`), not `--p3` (now amber = Medium).
- Checked: all ten reports and the headline figures, Day and Night, no console errors.

### IDs in Manrope, no underline — global (3 Nov 2026, user)
- `--f-mono` (css/tokens.css) now points at Manrope instead of Roboto Mono, so every ULD ID, flight number, WO / AL / CAM- code and every other rule that used the mono face is Manrope (tabular digits). The token name is kept so nothing else had to change. The Map's evidence label (`js/pages/map.js`, SVG text) also moved to Manrope. Supersedes §1 principle 6 / §4 "mono for IDs".
- `.ulink` (ULD links, css/components.css): the dotted underline is gone; the ID turns the primary colour on hover / focus.
- The design system page's typography section updated to match.
- Checked: 64-page audit — 0 errors, 0 overflow, no new contrast flags.

### 3 Nov 2026 — Alert ID above the alert title
- Dashboard "Needs attention" alert cards and Alerts page cards (open and closed) now show the alert ID (e.g. AL-90412) in a small grey line above the type. Tasks (Review / Approval / Inspection) unchanged.
- Files: js/pages/dashboard.js (`dac` takes `aid`), js/pages/alerts.js (`top`), css/pages/dashboard.css, css/pages/alerts.css (`.ac-top` min-height 38 → 52 so every card's rows still line up).

### 4 Nov 2026 — Dashboard page spacing = inner pages
- The Dashboard had its own page padding (20px top · 24px sides · 28px bottom; 16/16/24 under 700px). Removed both overrides in css/pages/dashboard.css, so it now uses the shared `.stage` padding from layout.css (12px top/bottom · 14px sides) like every inner page. The header’s -4px top pull is also gone, so the first item starts 12px below the top bar as on inner pages.

### 4 Nov 2026 — One focus look for every search field
- Clicking an inner-page search (`.bigsearch`: ULD list, Users, Roles, Reports, Audit log, Menus, Settings, setup lists) showed a grey 1px edge: the pointer stays on the field after the click, and the later `.bigsearch:hover` rule in components.css replaced the focus ring.
- css/v2.css: every search (`.search`, `.bigsearch`, `.wsrch input`, `.ufq`, any `input[type=search]`) now takes the header search's focus look — primary 1.5px edge, 4px soft primary ring, panel background, primary icon — and it holds while hovered.

### 4 Nov 2026 — Skeleton screens on every page
- **What:** grey placeholder shapes while content loads. `UI.skeleton(el, {ms, keep})` (js/ui.js) measures the element's real layout and draws a skeleton in the same places — surfaces keep their colour and edge; text lines, controls, icons and charts become neutral grey shapes with one soft sweep. Coloured parts (table header, icon tiles, tints, dots, primary edges) turn grey, in day and night. No sweep under reduced motion. No per-page code: all 35 desktop pages get it through ui.js.
- **When:**
  - page open (the content stays hidden until its skeleton is drawn, so the real page never flashes first);
  - a tab / segmented button / filter select in the page changes — only that panel (or the page when the panel is the page), with its tabs, filters and search left live (`keep`); re-clicking the current tab does nothing;
  - a side sheet (`UI.drill`) opens or changes tab.
- **Not on:** the Dashboard's 10 s live refresh, the header, the side menu, small menus and dialogs, design-system samples, or anything marked `data-nosk`.
- **Timing:** data is local, so the wait is simulated — `UI.SK_MS` 420 ms on page open (×0.75 for tab/filter, ×0.8 for sheets). `?nosk` in the address turns it off; a timer fallback means a background tab can never stay hidden.
- **Styles:** css/v2.css (`--sk`, `--sk-hi`, `.skl`, `.skk`, `.skx`, `sk-sweep`, `sk-in`). **Design system:** new "Skeleton (loading)" section with a replay demo (replaces the old "no loading skeleton" gap note).

### 21 Dec 2026 — Side menu shows only the finished-for-now pages
- The side menu now lists only **Dashboard, Flights, Alerts & Exceptions** (Operations) and **ULD Registry** (ULD). ULD 360° and Register / Edit open from the Registry as before. Every other item (Transfers, Inventory, Serviceability, Vision, Insights, Administration) is hidden; empty sections disappear.
- Hidden, not removed: the page files stay and still open by direct link or from in-page buttons.
- js/nav-config.js: one list, `MENU_ON = 'dashboard flights alerts uld-list'` — add a key to bring an item back. Items not in it get `off:true`; `navOff(href)` tells whether a page is hidden.
- js/shell.js: the menu skips `off` items; the header search leaves out records that open a hidden page (work orders, approvals, transfers, audits) and its placeholder now reads "Search ULD, flight, alert…".
- **Correction, same day:** the items are no longer hidden — the whole side menu shows again. Only Dashboard, Flights, Alerts & Exceptions and ULD Registry open; every other item is `built:false`: dimmed (css/v2.css `.nv-i[data-built="0"]`) and a click shows "<name> — screen not built yet" instead of opening. The header search still leaves out records that would open one of those pages.
