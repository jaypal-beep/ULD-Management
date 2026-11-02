# UI Standard

The visual and interaction standard for our operations consoles: one look, one feel, one set of rules,
so any product built on it looks and behaves like a sibling.

- **Scope:** colour, status, type, spacing, shape, the app shell, every component, charts, motion, responsive
  behaviour, accessibility and the words on screen.
- **How to use it:** copy the tokens in [Appendix A](#appendix-a--token-sheet-copy-paste) into the new product first,
  then build components exactly as described here. Never type a colour, radius or shadow value into a component;
  always use a token.
- **Source of truth:** every value in this file was measured from the running reference product in both skins
  (day and night) on 29 Oct 2026.

---

## Contents

1. [Principles](#1-principles)
2. [Colour](#2-colour)
3. [Status colours](#3-status-colours)
4. [Category colours](#4-category-colours)
5. [Colour themes](#5-colour-themes)
6. [Typography](#6-typography)
7. [Spacing and layout](#7-spacing-and-layout)
8. [Shape and depth](#8-shape-and-depth)
9. [App shell: top bar, side menu, page header, breadcrumb](#9-app-shell)
10. [Buttons](#10-buttons)
11. [Cards and panels](#11-cards-and-panels)
12. [Tables](#12-tables)
13. [Chips, tags and badges](#13-chips-tags-and-badges)
14. [Forms and controls](#14-forms-and-controls)
15. [Progress, meters and rings](#15-progress-meters-and-rings)
16. [Charts](#16-charts)
17. [Overlays: popups, drawers, menus, toasts, tooltips](#17-overlays)
18. [States: hover, focus, selected, disabled, empty, loading, error](#18-states)
19. [Icons](#19-icons)
20. [Motion](#20-motion)
21. [Responsive behaviour](#21-responsive-behaviour)
22. [Accessibility](#22-accessibility)
23. [Writing on screen](#23-writing-on-screen)
24. [Review checklist (do / don't)](#24-review-checklist)
- [Appendix A — Token sheet (copy-paste)](#appendix-a--token-sheet-copy-paste)
- [Appendix B — Theme generator](#appendix-b--theme-generator)

---

## 1. Principles

1. **Colour means something.** The brand colour marks what you can act on (primary buttons, the selected item,
   links). Status colours mark state. Nothing else is coloured. Never use a status colour for decoration.
2. **Calm surfaces, strong content.** White (day) or deep navy (night) cards on a slightly darker page, a soft
   shadow instead of heavy borders, no gradients except on primary surfaces.
3. **Titles only.** A page, card, drawer or popup has a title and nothing under it. No sub-lines or taglines.
   Facts about the item go in a facts strip, not under the title.
4. **State on the left edge.** A row or card that carries a state (late, at risk, failed) shows it as a
   **3 px left edge** in the status colour, not a tinted background.
5. **One component, one look.** Every table, every dropdown, every switch looks the same on every screen.
   No page invents its own variant.
6. **Numbers first.** Figures are big, bold and tabular; the label sits under them in a quieter tone.
7. **Popups over pages.** Short forms and confirmations open in a popup, not on a new page.
8. **Both skins are designed, not inverted.** Day and night have their own values; both are checked.
9. **Readable always.** Every text colour on its background is at least 4.5 : 1; colour never carries
   meaning alone (there is always a word, number or icon too).
10. **Sentence case, no shouting.** No UPPERCASE labels anywhere.

---

## 2. Colour

Two skins: **Day** (default) and **Night**. The root element carries `data-view="day"` for day; night is the base.

### 2.1 Surfaces

| Token | Role | Day | Night |
|---|---|---|---|
| `--void` | Page background (behind cards) | `#F3F5F8` | `#0E1018` |
| `--panel` | Card, panel, top bar, side menu, popup, drawer, table rows | `#FFFFFF` | `#161925` |
| `--panel-2` | Raised surface inside a panel | `#FFFFFF` | `#1E2233` |
| `--card` | Inset well: KPI tiles, figure tiles, fields at rest, header tiles | `#F4F6F9` | `#1E2232` |
| `--sheet` | Side drawer surface | `#FFFFFF` | `#161925` |
| `--track` | Empty part of bars, meters, progress | `#E9EDF2` | `#262B3E` |
| `--gauge-track` | Empty part of rings and gauges | `#E9EDF2` | `#232838` |

### 2.2 Lines

| Token | Role | Day | Night |
|---|---|---|---|
| `--edge` | Hairline borders, card rings, header bottom line | `#E8EBF0` | `#2B3145` |
| `--edge-2` | Control borders (fields, buttons, switches), stronger dividers | `#D3D8E1` | `#3D4560` |
| `--rule` | Row dividers inside tables and lists | `#EDF0F4` | `rgba(61,69,96,.55)` |

### 2.3 Text (ink)

| Token | Role | Day | Night |
|---|---|---|---|
| `--ink` | Titles, values, primary text | `#101328` | `#F4F5F9` |
| `--ink-2` | Body text, table cells, button text | `#3D4256` | `#C9CCD9` |
| `--ink-3` | Labels, captions, placeholders, inactive tabs | `#656A7D` | `#8E93A8` |
| `--on-solid` | Text or icon on any strong fill | `#FFFFFF` | `#FFFFFF` |

### 2.4 Brand (accent) family — default Blue

| Token | Role | Day | Night |
|---|---|---|---|
| `--btn-pri` | Primary fill: primary buttons, table header, menu block, avatar, icon tiles | `#3068FC` | `#3068FC` |
| `--btn-pri-h` | Primary hover | `#2558E0` | `#4377FF` |
| `--btn-pri-a` | Primary pressed | `#1F4FD1` | `#2558E0` |
| `--btn-pri-ink` | Text on primary | `#FFFFFF` | `#FFFFFF` |
| `--btn-pri-glow` | Hover glow under primary | `rgba(48,104,252,.30)` | `rgba(67,119,255,.35)` |
| `--accent` | Brand text and icons: links, selected item text, active nav, focus ring | `#3068FC` | `#6B93FF` |
| `--accent-dim` | Selected background (active nav item, selected row, count chip) | `#EEF3FF` | `#1A2647` |
| `--accent-bg` | Light brand wash: hover on brand items, active filter, focus halo | `rgba(48,104,252,.10)` | `rgba(107,147,255,.16)` |
| `--btn-sec-bd` / `-bg` / `-h` / `-ink` | Secondary button border / fill / hover / text | `#3068FC` / `#EEF3FF` / `#E0E9FF` / `#2D5BD8` | `#4C72E0` / `rgba(48,104,252,.16)` / `rgba(48,104,252,.26)` / `#B8CBFF` |
| `--btn-ring` | Keyboard focus ring on buttons | `rgba(48,104,252,.35)` | `rgba(107,147,255,.45)` |
| `--pri-g1` → `--pri-g2` | Gradient stops for primary surfaces (equal for solid themes) | `#3068FC` → `#3068FC` | same |

### 2.5 Interaction overlays

| Token | Role | Day | Night |
|---|---|---|---|
| `--hover` | Hover wash on rows, list items, ghost buttons | `rgba(16,19,40,.035)` | `rgba(255,255,255,.04)` |
| `--sel` | Selected wash | `rgba(48,104,252,.08)` | `rgba(107,147,255,.14)` |
| `--scrim` | Behind popups and drawers | `rgba(16,19,40,.32)` | `rgba(5,6,12,.62)` |

### 2.6 Rules

- The page is `--void`; everything you read sits on `--panel`. Inset tiles inside a card use `--card`.
- Text is `--ink` / `--ink-2` / `--ink-3` only. Never put a status colour on body text; status text uses the
  status **ink** tokens (§3).
- Brand colour appears on: primary buttons, the table header band, the menu button block, the logo mark, avatar,
  icon tiles, links, the selected item, focus rings. Nowhere else.

---

## 3. Status colours

Status colours never change with the colour theme. Every status has **five** values, each with one job:

| Value | Token pattern | Use for |
|---|---|---|
| **Solid** | `--p1` | Dots, bars, chart marks, the 3 px left edge, ring segments |
| **Ink** | `--ink-p1` | Status text: chip text, a red number, a status word |
| **Tint** | `--tint-p1` | Chip background, soft status box background |
| **Strong** | `--p1-s` | Fills that carry **white** text or a white icon (badges, ticks, step numbers, markers) — ≥ 4.5 : 1 with white |
| **Flow** | `--f-late` | The same family named by process stage, for charts and pipelines (§3.3) |

### 3.1 The status set

| Status | Meaning | Solid (both skins) | Ink — Day | Ink — Night | Tint — Day | Tint — Night | Strong (white text) |
|---|---|---|---|---|---|---|---|
| **Critical** (`p1`) | Broken, blocked, overdue, failed, must act now | `#F04452` | `#C8202F` | `#FF8A95` | `#FEEEEF` | `#39202C` | `#D63343` |
| **High / Warning** (`p2`) | At risk, due soon, needs attention today | `#FF810E` | `#A3540C` | `#FFAE66` | `#FFF2E6` | `#3B2A21` | `#C2410C` |
| **Medium / Info** (`p3`) | In progress, informational, moving | `#00B4F8` | `#1A7391` | `#5CCFFA` | `#E6F7FD` | `#123247` | `#0077B6` |
| **Success / OK** (`ok`) | Done, healthy, on track, within target | `#7DD590` | `#23773A` | `#8BDB9E` | `#ECF8EF` | `#263736` | `#23863F` |
| **Caution / Risk** (`risk`) | Early warning, approaching a limit (softer than High) | `#FDBA1A` | `#8C6200` | `#FFD25E` | `#FFF7E1` | `#3B3323` | — (use dark text) |
| **Special / AI** (`gap`) | Machine-suggested, pending human review, special handling | `#8A7CFB` | `#5A47E6` | `#A99EFF` | `#F2F0FF` | `#292947` | `#6550E0` |
| **Neutral / Idle** (`idle`) | Inactive, not applicable, waiting, unknown | `#A3A8B8` | `#5E6378` | `#B3B7C6` | `#F1F2F5` | `#2D303D` | `#6B7080` |

**Severity ladder** used for alerts and priorities: **Critical** (`p1`) › **High** (`p2`) › **Medium** (`p3`) ›
**Low** (`ok`). Always show the word as well as the colour.

### 3.2 Where each value goes

| Element | Value |
|---|---|
| Status chip | Tint background + Ink text (§13.1) |
| Status dot (7–8 px circle) | Solid |
| Left edge of a row or card in that state (3 px) | Solid |
| A number in that state (e.g. an overdue count) | Ink |
| Count badge with white number (menu, bell) | Strong (`--p1-s` for alerts) |
| Progress or meter fill in that state | Solid |
| Soft status box (warning panel) | Tint background + 1 px edge of the solid at 30 % |
| Chart series that represent the state | Solid |

### 3.3 Flow palette (process stages)

The same status family, named by where something is in a process — for pipelines, stacked bars and legends.

| Token | Stage | Colour (both skins) |
|---|---|---|
| `--f-done` | Completed / available | `#7DD590` |
| `--f-prog` | In progress | `#00B4F8` |
| `--f-asg` | Assigned / committed (brand-blue, fixed) | Day `#3068FC` · Night `#6B93FF` |
| `--f-risk` | At risk | `#FDBA1A` |
| `--f-warn` | Warning | `#FF810E` |
| `--f-late` | Late / failed | `#F04452` |
| `--f-wait` | Waiting / away | `#A3A8B8` |
| `--f-gap` | Special / AI | `#8A7CFB` |
| `--f-na` | Not applicable / empty | Day `#E2E5EB` · Night `#343A4F` |

### 3.4 Rules

- A state is shown **once** per item: a chip **or** a left edge **or** a coloured number — pick the strongest
  one for the context, do not stack all three.
- Never put white text on the bright solid colours; use the **Strong** value.
- Green means "good" only. Do not use green for the brand.

---

## 4. Category colours

For **types** of things (not states): kinds of task, kinds of alert, source systems. Fixed in both skins.
A category chip is a 14 % wash of the colour, text mixed 78 % colour + 22 % ink, and a 1 px ring at 30 %.

| Token | Colour | Token | Colour |
|---|---|---|---|
| `--cat-red` | `#E03131` | `--cat-blue` | `#1C7ED6` |
| `--cat-violet` | `#7C3AED` | `--cat-teal` | `#0CA678` |
| `--cat-pink` | `#D6336C` | `--cat-lime` | `#66A80F` |
| `--cat-orange` | `#E8590C` | `--cat-brown` | `#9C6644` |
| `--cat-cyan` | `#1098AD` | `--cat-green` | `#2F9E44` |
| `--cat-amber` | `#F08C00` | `--cat-grey` | `#868E96` (other / unknown) |
| `--cat-indigo` | `#4263EB` | `--cat-deep` | `#0C8599` |

Rules: assign each category one colour and keep it on every screen; never use category colours to show
severity; with more than 14 categories, group the rest under **Other** (`--cat-grey`).

---

## 5. Colour themes

Users can pick the brand colour. **Only the brand family changes** (§2.4); surfaces, ink, status and category
colours never change.

- **Default:** Blue `#3068FC`.
- **Solid presets:** Magenta `#FF33E0` · Orange `#FF5A30` · Purple `#8F33FC` · Pink `#FF3399` · Red `#FF3333`.
- **Gradient presets** (two stops): Ocean `#5E86E0 → #0F2A6E` · Copper `#E8A060 → #9A4A20` ·
  Dusk `#7B5FE6 → #951A44` · Twilight `#B064EA → #1E3F96` · Amber `#8E3A1E → #DCB80A`.
- **Custom:** any colour from a picker.

Every theme is **generated** from one base colour so text always stays readable — see
[Appendix B](#appendix-b--theme-generator). Gradient themes paint primary buttons (135°), the table header
band (top → bottom) and icon tiles / avatar (160°); everything else uses the solid brand colour.

---

## 6. Typography

### 6.1 Families

| Token | Stack | Use |
|---|---|---|
| `--f-ui` | `'Manrope', 'Segoe UI', system-ui, sans-serif` | Everything, including numbers |
| `--f-mono` | `'Roboto Mono', 'Consolas', monospace` | Codes and identifiers only (IDs, serials, references) |

Load Manrope 400 / 500 / 600 / 700 / 800 and Roboto Mono 400–700. Turn on
`font-variant-numeric: tabular-nums` wherever numbers line up (tables, KPIs, counters, clocks).
Smoothing: `-webkit-font-smoothing: antialiased`.

### 6.2 Type scale (measured)

| Role | Size / line height | Weight | Colour | Letter spacing |
|---|---|---|---|---|
| Hero tile number | 40 / 40 px | 800 | `--ink` | −0.03 em |
| Big figure (headline %) | 32 / 32 px | 700 | status ink or `--ink` | −0.025 em |
| Hero figure (widget) | 30 / 30 px | 800 | `--ink` | −0.02 em |
| KPI value | 26 / 26 px | 800 | `--ink` | −0.025 em |
| Figure tile value | 24 / 24 px | 800 | `--ink` | −0.02 em |
| Page title (H1) | 20 / 24 px | 800 | `--ink` | −0.02 em |
| List-row number | 20 / 20 px | 700 | status ink or `--ink` | 0 |
| Drawer title | 18 / 25 px | 700 | `--ink` | −0.01 em |
| Popup title | 16 / 22 px | 700 | `--ink` | 0 |
| Card title / brand name / clock | 15 / 19.5 px | 700 | `--ink` | −0.01 em |
| Section title (inside a card or drawer) | 13.5 / 19 px | 700 | `--ink` | 0 |
| List-row name, tooltip title | 13.5 / 19 px | 700 | `--ink` | 0 |
| **Body (default)** | **13 / 18.2 px (1.4)** | **400** | `--ink` / `--ink-2` | 0 |
| Table cell, button, field, tab, select | 12.5 / 17.5 px | 400–600 | `--ink-2` / `--ink` | 0 |
| KPI label | 12.5 / 16 px | 600 | `--ink-3` | 0 |
| Field label, table header, chip | 12 / 16.8 px | 500 (label) · 600–700 (header, chip) | `--ink-3` / white / status ink | 0 |
| Caption, row detail, section label in menu | 11.5–12 / 16 px | 400–600 | `--ink-3` | 0 |
| Badge, count, tooltip group label | 11 / 11 px | 700–800 | white or `--ink-3` | 0–0.02 em |

### 6.3 Rules

- **Sentence case everywhere.** No uppercase labels, no letter-spaced caps.
- Two label roles only: **section title** (13.5 / 700 / `--ink`) and **field label** (12 / 500 / `--ink-3`).
- Titles never wrap into a second line with a sub-line under them — titles only (§1).
- Numbers: one decimal at most for percentages (98.8%); always the same decimals within one list or chart
  (98.8% and 99.0%, never 98.8% and 99%).

### 6.4 Text size setting

Users choose the text size; the whole UI scales (root zoom), layout stays one screen tall.

| Setting | Scale |
|---|---|
| Extra small | 0.90 |
| Small | 0.95 |
| **Default** | **1.00** |
| Large | 1.08 |
| Extra large | 1.16 |

---

## 7. Spacing and layout

### 7.1 Spacing scale

Use only these steps: **2 · 4 · 6 · 8 · 10 · 12 · 14 · 16 · 20 · 24 · 28 · 32** px.

| Where | Value |
|---|---|
| Page padding (content area) | 20 px top · 24 px sides · 28 px bottom |
| Gap between cards (grid gap) | 16 px |
| Card header padding | 16 px top · 20 px sides · 12 px bottom |
| Card body padding | 0 · 20 px sides · 20 px bottom |
| Gap between items inside a header | 12 px |
| Tile padding (KPI / figure tile) | 14 px × 16 px |
| Gap between tiles | 10 px |
| Table cell padding | 12 px (header 10 px × 12 px) |
| List row padding | 12 px × 4 px |
| Popup header / body / footer | 16×18×12 / 14×18×16 / 12×18×14 px |
| Drawer header / body | 17 × 24 px / 20 × 24 × 28 px |
| Icon to label (buttons, menu) | 6–12 px (button 6–7, menu item 12) |

### 7.2 Page structure

```
┌──────────────────────────────── Top bar (60 px) ─────────────────────────────────┐
│ ☰ │ Logo · Product name │ Breadcrumb …              Clock · Search · Bell · Profile │
├───────────────────────────────────────────────────────────────────────────────────┤
│  Page title                                              Status pill · Actions    │  page header
│                                                                                   │
│  ┌──────────── card ────────────┐ ┌───── card ─────┐                              │  12-column grid
│  │ Title              controls  │ │ Title          │                              │  16 px gaps
│  │ body                         │ │ body           │                              │
│  └──────────────────────────────┘ └────────────────┘                              │
└───────────────────────────────────────────────────────────────────────────────────┘
```

### 7.3 Grid

- **12 columns**, 16 px gap, inside the page padding.
- Card widths: **Full** (12), **Wide** (8 = ⅔), **Half** (6), **Narrow** (4 = ⅓).
- A row is filled left to right; the last card in a row stretches to fill it, so a layout never has holes.
- Card collections (queue cards, catalogue cards) use an auto grid: `repeat(auto-fill, minmax(210–330px, 1fr))`,
  giving 5 / 4 / 3 / 2 / 1 columns as the screen narrows.

### 7.4 Breakpoints

| Width | Behaviour |
|---|---|
| ≥ 1301 px | Full desktop: 12-column grid |
| ≤ 1300 px | Two columns: Full and Wide cards span both, others take one |
| ≤ 1180 px | Top-bar counters hide |
| ≤ 900 px | One column; tables scroll sideways inside their card |
| ≤ 760 px | Multi-column tile groups become one column |
| ≤ 700 px | Phone top bar: breadcrumb, product name and clock hide; card headers wrap, controls go full width |
| ≤ 520 px | KPI tiles 2 per row; small figure groups 3 per row |

No horizontal page scroll at any width (minimum 360 px). Side gutter on phone: 16 px.

---

## 8. Shape and depth

### 8.1 Corner radius

| Token / value | Use |
|---|---|
| `--r-panel` **16 px** | Cards, panels, popups, drawers |
| **14 px** | Chart tooltip card, catalogue popup, status tile |
| `--r-card` **12 px** | Tiles inside cards, list cards, toasts, dropdown list, alert cards |
| `--r-ctl` **10 px** | Buttons, fields, selects, search, segmented switch, header tiles, menu items, table header ends |
| **8–9 px** | Small buttons, avatar, popup buttons, tooltip rows, dropdown options, status pill |
| **7 px** | Selected segment inside a switch |
| `--r-chip` **6 px** | Chips, tags, severity labels |
| **5 px** | Checkbox, count chip inside a tab |
| **4 px** | Progress / meter bars and their fills |
| **999 px** | Count badges (true circles), dots, toggles |

### 8.2 Shadows

| Token | Use | Day | Night |
|---|---|---|---|
| `--sh-card` | Small lift | `0 1px 2px rgba(16,19,40,.04)` | `0 1px 2px rgba(0,0,0,.25)` |
| `--sh-1` | Cards and panels at rest | `0 1px 2px rgba(16,19,40,.04), 0 6px 20px -8px rgba(16,19,40,.08)` | `0 1px 2px rgba(0,0,0,.30), 0 8px 24px -10px rgba(0,0,0,.45)` |
| `--sh-2` | Popups, menus, toasts, open side menu, tooltips | `0 4px 12px rgba(16,19,40,.06), 0 24px 48px -16px rgba(16,19,40,.16)` | `0 4px 12px rgba(0,0,0,.35), 0 24px 56px -16px rgba(0,0,0,.6)` |
| Drawer | Side drawer | `-24px 0 64px -12px rgba(0,0,0,.28)` | same |

**Night ring:** shadows do not read on dark surfaces, so every card at night also gets
`inset 0 0 0 1px var(--edge)`.

### 8.3 Borders

- Prefer a 1 px **inset box-shadow ring** (`inset 0 0 0 1px var(--edge-2)`) over a CSS border for controls,
  tiles and chips — it does not change the element's size.
- Cards have no border in day (shadow only), a hairline ring at night.
- Header bottom line: `0 1px 0 var(--edge)`.

---

## 9. App shell

### 9.1 Top bar (60 px, `--panel`, bottom line `0 1px 0 var(--edge)`)

Left to right:

| Part | Spec |
|---|---|
| **Menu button** | 60 × 60 px block, full height, fill `--btn-pri`, white icon (18 px, 3 lines); hover / open `--btn-pri-h` |
| **Brand** | Logo mark 36 × 36 px, radius 10, fill `--btn-pri`, white glyph 18 px · product name 15 / 700 `--ink`, one line · padding 0 26 px 0 18 px · full-height 1 px divider `--edge` on the right · 28 px gap after |
| **Breadcrumb** | 13 px / 500 `--ink-3`, separator `›`, current page 13 / 700 `--ink`. First item is the home page **by its name** ("Dashboard"), clickable; on the home page itself the crumb is just its name |
| *(flex space)* | |
| **Right tiles** | 40 px high, radius 10, fill `--card`, no border, 10 px apart, hover fill `--edge`. Order: **clock · search · notifications · profile** |
| Clock | `hh:mm:ss` 15 / 700 + a time-zone switch (white inset, 26 px buttons, selected = `--accent-bg` + `--accent`) |
| Search | 40 px icon tile at rest; on click or `/` it opens to a 320 px field with a `--btn-pri` 1.5 px ring + 4 px `--accent-bg` halo |
| Notifications | 40 px icon tile, bell 16–18 px, count badge (§13.3) at top-right (−6 px) with a 2.5 px `--panel` ring |
| Profile | Pill 40 px high, padding 0 10 px 0 4 px · avatar 32 × 32, radius 8, `--btn-pri` (theme gradient 160°), initials 12 / 800 white · name 13.5 / 600 · open = `--accent-bg` + 1 px `--btn-pri` ring |

### 9.2 Side menu (opens from the menu button, over the content)

| Part | Spec |
|---|---|
| Panel | Width 248 px, below the top bar, full height, `--panel`, padding 14 × 12 px, items 6 px apart, shadow `1px 0 0 var(--edge)` + `--sh-2` when open; slides in 200 ms |
| Section label | 11.5–12 / 600–700 `--ink-3`, sentence case, 8 px above, 2 px below |
| Item | 40 px high, radius 10, padding 0 11 px, icon 18 px + label 12.5–13 / 500 `--ink-2`, 12 px gap |
| Item hover | Text `--ink`, 1 px `--edge-2` ring |
| **Active item** | Fill `--accent-dim`, text and icon `--accent` |
| Count badge | Right-aligned, circle 20 px, `--p1-s` fill, white 11 / 700 tabular (§13.3) |
| Hidden sections | A whole section can be switched off; items a role cannot open are not shown |

### 9.3 Page header

- Page title (H1) 20 / 800 on the left, no sub-line.
- On the right: a **status pill** (32 px, white, radius 9, 1 px `--edge` ring; e.g. "● Live · Updated 16:34:14 · Pause")
  and **page actions** beside it — the main action as a primary button of the same 32 px height, 10 px gap.
- 12 px below the header to the content.

### 9.4 Detail page header

Back button (36 px square, radius 10) · icon tile (34 px, radius 9, brand fill, white icon) · title (ID or name)
· one status chip · on the right: pager (‹ 1 of 6 ›) and actions. Facts go in a **facts strip** under the header:
a row of 4–6 boxes (label 12 / 500 `--ink-3`, value 15–20 / 800 `--ink`, small note `--ink-3`).

---

## 10. Buttons

### 10.1 Variants

| Variant | Height | Padding | Radius | Fill | Text | Border | Use |
|---|---|---|---|---|---|---|---|
| **Primary** | 34 px (36 in popups) | 0 14 px (16 in popups) | 10 px (8 in popups) | `--btn-pri` (theme gradient 135°) | white 12.5 / 600 | none | The one main action of a view |
| **Secondary** | 34 px | 0 14 px | 10 px | `--btn-sec-bg` | `--btn-sec-ink` / 600 | 1 px `--btn-sec-bd` | The important second action next to a primary |
| **Default** | 34 px | 0 14 px | 10 px | `--panel` | `--ink-2` 12.5 / 600 | 1 px `--edge-2` | Every other action |
| **Danger** | 34 px | 0 14 px | 10 px | `--panel` | `--ink-p1` | 1 px `--edge-2` | Delete, reject, remove |
| **Danger (confirm)** | 34–36 px | 0 16 px | 8–10 px | `--p1-s` | white | none | The confirm button of a destructive popup |
| **Small / toolbar** | 26–32 px | 0 10–12 px | 8 px | `--panel` | `--ink-2` 11.5–12 / 600 | 1 px `--edge-2` ring | In card headers and toolbars |
| **Icon-only** | 28 × 28 (close), 40 × 40 (top bar) | 0 | 10 px | `--panel` / `--card` | `--ink-2` | 1 px `--edge-2` (close) / none (top bar) | Close, more, icon actions — always with a tooltip |
| **Link** | — | 0 | — | none | `--accent` / 600, underline offset 2 px | none | Inline navigation ("View →", "Open …") |

### 10.2 States

| State | Primary | Default / secondary |
|---|---|---|
| Hover | `--btn-pri-h` (gradient: brightness 1.08) + glow `0 4px 12px -4px var(--btn-pri-glow)` | border `--ink-3`, text `--ink` / fill `--btn-sec-h` |
| Pressed | `--btn-pri-a` (brightness 0.94), moves down 1 px, no glow | moves down 1 px |
| Keyboard focus | 2 px outline `--btn-ring`, offset 2 px | same |
| Disabled | 45–50 % opacity, `not-allowed` cursor, no hover | same |
| Danger hover | — | border `--p1`, fill `--tint-p1` |

### 10.3 Rules

- **One primary button per view** (per card header, per popup, per drawer).
- Button text is a verb: "Save", "Open report", "Add widget". Popups put Cancel left of the confirm button.
- Icons in buttons: 14 px, 6–7 px from the text, before the label.
- A button that opens a popup ends with "…" ("Reset…" is optional; "Add widget" uses "+").

---

## 11. Cards and panels

### 11.1 Card

| Part | Spec |
|---|---|
| Container | `--panel`, radius 16, shadow `--sh-1` (night: + 1 px `--edge` ring) |
| Header | Padding 16 × 20 × 12 px, flex row: **title** left (15 / 700, no dot, no sub-line), **controls** right (selects, switch, one primary button), 12 px gap |
| Body | Padding 0 × 20 × 20 px |
| Footer (optional) | A legend or source line, 12 / 400 `--ink-3`, top hairline `--edge` |
| Hover (when the whole card opens something) | Lift 2 px, 1.5 px `--accent` ring, glow `0 10px 22px -14px var(--btn-pri-glow)`, 200 ms |
| Selected | 2 px `--accent` inset ring |

### 11.2 Tiles inside cards

| Tile | Spec |
|---|---|
| **KPI tile** | `--card` fill, radius 12, padding 14 × 16, 1 px `--edge` ring · value 26 / 800 · share beside it 13 / 600 `--ink-3` · label under it 12.5 / 600 `--ink-3` with a 7 px colour dot (the series colour) |
| **Figure tile** | `--card`, radius 12, padding 14 · value 24 / 800 (status ink when it is a problem) · label 12 / 600 `--ink-3` · groups of 3 per row, 10 px gap |
| **Hero / status tile** | `--card`, radius 14, padding 18 · 40 / 800 number · "x % of N" 12.5 / 600 `--ink-3` · a 6 px meter · 3 px left edge in the status colour |
| **Icon tile** | 34 × 34 px, radius 9, brand fill (theme gradient 160°), white icon 16–18 px |

### 11.3 List rows (inside cards)

Grid: `dot (10 px) · name / detail · number · chevron (16 px)`.

| Part | Spec |
|---|---|
| Row | Padding 12 × 4 px, divider `1px solid var(--rule)` (none after the last), hover `--hover` + chevron moves 2 px right |
| Dot | 8 px circle, status solid |
| Name | 13.5 / 700 `--ink` |
| Detail | 12 / 400 `--ink-3`, one line with "…" |
| Number | 20 / 700, status ink when it is a problem, right-aligned |
| Empty row | 60 % opacity, not clickable |

### 11.4 Facts strip

A bordered row of facts directly under a detail header: equal boxes, 1 px `--edge` dividers between them,
label 12 / 500 `--ink-3` on top, value 15–20 / 800, optional note 11.5 `--ink-3`.

### 11.5 Status box

A soft box for a warning or note inside a card: `--tint-<status>` background, 1 px ring of the solid at 30 %,
radius 10–12, padding 10 × 12, text `--ink`.

---

## 12. Tables

| Part | Spec |
|---|---|
| Table | Full width, collapse, on `--panel`; **white rows, no grey fill, no outer box** |
| **Header band** | Fill `--btn-pri` (theme gradient top → bottom), text **white 12 / 700**, sentence case, padding 10 × 12, no wrap; first cell radius 10 px left, last cell 10 px right |
| Header checkbox | White outline; checked = white fill with brand tick |
| Sort | Header text is the button; arrow ▲▼ after it in white |
| Cell | Padding 12 px, 12.5 / 400 `--ink-2`; key value **bold `--ink`**; row divider `1px solid var(--rule)` |
| Row height | ≈ 60 px with a second line, ≈ 44 px single line |
| Numbers | Right-aligned, tabular figures, units in the header ("Cost (₹)", "Age (h)") |
| IDs / codes | `--f-mono` 600 |
| Sub-line in a cell | 11.5 px `--ink-3`, 3 px above |
| Row hover | `--hover` on every cell, pointer when the row opens something |
| Selected row | `--accent-dim` on every cell |
| **State row** | **3 px left edge** in the status solid on the first cell (`box-shadow: inset 3px 0 0 var(--p1)`); no tint |
| Status column | A status chip (§13.1) |
| Group row | 12 / 700 `--ink-2` |
| Empty | One row across all columns: "Nothing for these filters." `--ink-3` |
| Long tables | Paging or "showing 60 — export has all" note under the table, 12 px `--ink-3` |
| Narrow screens | The table scrolls sideways inside its card; the page never does |

---

## 13. Chips, tags and badges

### 13.1 Status chip

| Spec | Value |
|---|---|
| Size | 22 px high, padding 0 8 px, radius 6 |
| Text | 12 / 600, status **ink**, sentence case |
| Background | Status **tint** |
| Border / dot | None |

| Status | Day text / fill | Night text / fill |
|---|---|---|
| Critical | `#C8202F` / `#FEEEEF` | `#FF8A95` / `#39202C` |
| High | `#A3540C` / `#FFF2E6` | `#FFAE66` / `#3B2A21` |
| Medium / Info | `#1A7391` / `#E6F7FD` | `#5CCFFA` / `#123247` |
| Success | `#23773A` / `#ECF8EF` | `#8BDB9E` / `#263736` |
| Caution | `#8C6200` / `#FFF7E1` | `#FFD25E` / `#3B3323` |
| Special / AI | `#5A47E6` / `#F2F0FF` | `#A99EFF` / `#292947` |
| Neutral | `#5E6378` / `#F1F2F5` | `#B3B7C6` / `#2D303D` |

**Severity chip** (priority in a list): same as the status chip, 700 weight, may carry a 5 px dot before the word.

### 13.2 Other chips and tags

| Type | Spec |
|---|---|
| **Category chip** | 22 px, radius 6, 11.5 / 600, colour wash (§4) |
| **Tag** (a code or plain attribute) | 12 px, `--ink-2` on `--panel`, 1 px `--edge-2` ring, radius 6, padding 1 × 7 |
| **Filter chip / active filter** | Field with `--accent-bg` fill, `--accent` text 700, 1 px `--accent` ring |
| **Change pill** (▲ 2.1 % vs last week) | 21 px, radius 6, padding 3 × 8, 11.5 / 700, status ink on a 14 % status wash |
| **Width / info pill** | 99 px radius, `--card` fill, 11 / 600 `--ink-2` |
| **Live indicator** | 6 px green dot (blinks 1.6 s) + "Live" 11 / 700 `--ink-ok` |

### 13.3 Count badges

| Spec | Value |
|---|---|
| Shape | **True circle**: width = height (20 px; 16 px on small buttons), padding 0 2 px so 1–2 digits fit; 3+ digits grow into a short pill |
| Fill | `--p1-s` (alerts) — or the status **strong** value that matches |
| Text | White 11 / 700–800, tabular, letter-spacing 0, centred |
| On an icon | Top-right, −6 px, with a 2–2.5 px `--panel` ring to separate it |
| Zero | Hidden |

**Count chip inside a tab**: 18 px high, min 20 px wide, radius 5, 11 / 700; inactive = `--track` fill +
`--ink-2`; active tab = `--accent-dim` + `--accent` (or brand fill + white in a tab row).

---

## 14. Forms and controls

### 14.1 Field (input, select, textarea, search)

One style for every field.

| Spec | Value |
|---|---|
| Height | **36 px** in forms · **32–34 px** in toolbars, filters and card headers |
| Padding | 0 12 px (select: 32 px on the right for the ▾) |
| Radius | 10 px |
| Fill | `--panel` (white) |
| Border | 1 px inset ring `--edge-2` |
| Text | 12.5 / 500 `--ink`; placeholder `--ink-3` 400 |
| Hover | Ring `--ink-3` |
| **Focus** | Ring 1.5 px `--accent` + halo `0 0 0 3px var(--accent-bg)` |
| Disabled | 50 % opacity, `not-allowed` |
| Active filter | `--accent-bg` fill, `--accent` text 700, 1 px `--accent` ring |
| Textarea | Min 72 px, padding 9 × 12, line height 1.45, resizes vertically |
| Select arrow | 10 × 6 px chevron, stroke 1.6, `#7A8590`, 12 px from the right |
| Search | Field with a 15 px magnifier icon on the left, 9 px gap; `/` focuses the main search |

### 14.2 Field label and help

- Label above the field: 12 / 500 `--ink-3`, sentence case, 6 px gap.
- Required: the word *required* in the label (`--ink-3` italic) — never a lone red asterisk.
- Help or count under the field: 11.5 `--ink-3`; turns `--ink-ok` with "✓" when satisfied.
- Error: message under the field in `--ink-p1`, 11.5 px; success help in `--ink-ok`.
  *New-product standard:* also give the field a 1.5 px `--p1` ring while it is invalid.
- Form rows 14–16 px apart.

### 14.3 Dropdown list (open select)

| Spec | Value |
|---|---|
| Panel | `--panel`, radius 12, padding 6, 2 px between options, shadow `0 0 0 1px var(--edge-2), 0 16px 36px -12px rgba(0,0,0,.28), 0 4px 10px -4px rgba(0,0,0,.12)` |
| Option | Min 36 px, padding 0 10 × 0 12, radius 8, 13 / 500 `--ink-2` |
| Option hover / keyboard | `--hover`, text `--ink` |
| Selected option | `--accent-bg` fill, `--accent` text 700, check icon on the right |
| Group label | 11.5 / 700 `--ink-3`, padding 8 × 12 × 4 |
| Sub-option | Indented 28 px, `--ink-3` |
| Open field | Ring 1.5 px `--accent` + 3 px `--accent-bg` halo |
| Motion | Opens in 160 ms (scale .97 → 1, fade), closes in 120 ms |

### 14.4 Segmented switch (tabs and view switches)

| Part | Spec |
|---|---|
| Track | 34 px high, padding 3, radius 10, gap 2, fill `--seg-track` (Day `#EBEEF3`, Night `#0F1220`), 1 px ring `--seg-edge` (Day `#C9CFDA`, Night `#3D4560`) |
| Segment | 28 px high, padding 0 10 × 0 12, radius 7, 12.5 / 600 `--ink-3`, 7 px gap to its count |
| Selected | Fill `--seg-on` (Day white, Night `#272C40`), text `--ink` 700, ring `0 0 0 1px rgba(16,19,40,.10)` + `0 1px 3px rgba(0,0,0,.12)` |
| Hover | Text `--ink` |
| Count | §13.3 count chip |

Use it for 2–6 mutually exclusive views. More than 6 → a select.

### 14.5 Checkbox

16 × 16 px, radius 5, 1.5 px `--ink-3` border on `--panel`. Hover: border `--btn-pri` + 3 px `--accent-bg` halo.
Checked / indeterminate: `--btn-pri` fill, white tick (10 px) or dash (2 px), the tick pops in 150 ms.
Focus: 3 px `--btn-ring` halo. Disabled: 45 % opacity. On the brand table header it is reversed (white outline,
white fill when checked with a brand tick).

### 14.6 Radio choice (in popups)

Each option is a row 36 px high, padding 9 × 12, radius 10, `--card` fill, 1 px `--edge-2` ring, 10 px gap
between the radio and the text. Selected: 1.5 px `--accent` ring + `--accent-bg` fill + 700 text. In a destructive
popup the selected option uses a 1.5 px `--p1` ring on a 7 % red wash.

### 14.7 Toggle switch

For on/off settings that apply at once (no Save). Track **32 × 18 px**, radius 999, off = `--edge-2`,
on = `--accent`; white knob **14 px** (2 px inset, soft shadow) slides 14 px in 150 ms; focus = 2 px `--accent`
outline, offset 2 px.

---

## 15. Progress, meters and rings

| Element | Spec |
|---|---|
| **Meter / progress bar** | 6–8 px high, radius 4 (or 999 for 6 px), track `--track`, fill = brand gradient left → right (`--pri-g1 → --pri-g2`) for neutral amounts, status solid for a state |
| Thresholds (fullness, accuracy, completion) | ≤ 90 % brand / ok · > 90 % `--p2` · > 100 % `--p1` (or for "higher is better": ≥ target ok · within 3 points `--p2` · below `--p1`) |
| Label | Beside or under: "24 of 36 used · 67 %", 12 / 600 `--ink-3`, number bold `--ink` |
| **Ring / donut** | 10–12 px stroke, track `--gauge-track`, segments in status solids with 2 px surface gaps; centre number 20–24 / 800 + label 11.5 `--ink-3`; legend rows beside it (dot · name · count · %) |
| **Gauge** (semi-circle) | 210° → −30°, 9 px rounded stroke, track `--gauge-track`, value 17 / 700 in the colour of the state |
| **Step flow** (pipeline) | Equal columns; each step: number 20 / 700, label 12 / 600 `--ink-3`; done steps use `--ok-s` circle with white tick; current step brand fill; later steps `--track` |
| **Stacked composition bar** | 8–10 px, segments in flow colours (§3.3) separated by 2 px `--panel` gaps, outer ends rounded |

---

## 16. Charts

Rendered as SVG; colours always read from tokens so both skins and every theme work.

### 16.1 Common

| Part | Spec |
|---|---|
| Grid lines | **Dashed**, 1 px `--edge`; no axis lines except a solid `--edge-2` baseline under line charts |
| Axis labels | 11.5–12 / 600 `--ink-2`, Manrope, 10–14 px from the axis; long names wrap to two lines or the chart turns horizontal |
| Axis titles | None — the card title names the measure |
| Value labels | Bold 12 / 700 `--ink-2` at the end of bars / above points, only when there are ≤ 12 marks |
| Legend | Only for 2+ series: top-right, 8 px circles, 12 px `--ink-2`, 16 px between items |
| Empty | "No data for this period." centred `--ink-3` |
| Animation | 500 ms on first draw, 300 ms on update, cubic-out |

### 16.2 Bars

| Spec | Value |
|---|---|
| Fill | Brand gradient along the bar (`--pri-g1 → --pri-g2`); flat status colour when the bar *is* a state |
| **Track** | Every bar sits on a full-length track `--accent-dim` (the scale max); the hovered track deepens to 20 % brand |
| Width | Columns 44 % of the slot (max 40 px); horizontal bars 16 px |
| Ends | 6 px radius on the outer end only (stacked: only the two outer segments) |
| Stacked gaps | 1.5–2 px `--panel` border between segments |
| Hover | Whole column highlights; others stay (no fading); a soft brand glow on the hovered bar |
| Orientation | Columns when names fit (≥ 46 px per column); otherwise horizontal rows 34 px each |

### 16.3 Lines and areas

| Spec | Value |
|---|---|
| Line | 2.5 px, round caps and joins, smooth 0.25 (monotone), brand gradient left → right |
| Area | Gradient under the line: brand at 26 % (night 38 %) at the top → 2 % at the baseline |
| Points | ≤ 12 points: white-filled 10 px circles with a 2 px brand ring; more points: shown on hover only |
| Hover point | Scales 1.3–1.4×, fills with brand, 2.5 px `--panel` ring, soft glow |
| Crosshair | Dashed 1 px brand at 35 % |
| Target / baseline | Dashed 1 px `--ink-3` line with a small label "target 98 %" at the end |
| Comparison series | Dashed 2 px `--ink-3` (e.g. "expected"), no fill |

### 16.4 Chart tooltip card

One card for every chart and every hoverable figure.

```
┌──────────────────────────────┐
│ Title (13.5 / 700)           │
│ ┌──────────────────────────┐ │
│ │ Total             1,234  │ │  total row: --card, radius 8, value 16 / 800
│ └──────────────────────────┘ │
│ 45 % of all 2,740            │  optional sub-line 11.5 / 600 --ink-3
│ By status                    │  group label 11 / 700 --ink-3
│ ● Open            480   39 % │  rows: dot · name · number · share
│ ● Closed          754   61 % │
│ ──────────────────────────── │
│ ⚠ Over the 48 h limit        │  warning note in --ink-p2 / --ink-p1
│ Click to open                │  footer 11.5 --ink-3
└──────────────────────────────┘
```

| Spec | Value |
|---|---|
| Card | `--panel`, 1 px `--edge`, radius 14, `--sh-2`, **220–300 px wide**, body text 12.5 / 500 `--ink-2`; title row padding 12 × 14 px; appended to the page body so it is never clipped |
| Position | Beside the pointer (right, or left near the edge), never off screen, snapped to whole screen pixels so text stays sharp; no slide animation |
| Rows | 28 px, radius 8, 8 px gap: 8 px dot · name 12.5 / 500 `--ink-2` · number bold · share `--ink-3` |
| Order | **Title → Total → breakdown (number, then %) → extras (meter, notes) → click hint** |
| Percentages | Shares add up to 100 %; a non-zero share under 0.5 % shows "< 1 %" |

---

## 17. Overlays

Layer order (low → high): content · side menu (40) · drawer scrim / drawer · popup scrim / popup (900) ·
dropdown list (9500) · toast · tooltip.

### 17.1 Popup (dialog)

| Part | Spec |
|---|---|
| Scrim | `--scrim`, click closes (unless the popup holds unsaved input) |
| Box | Centred, width 440 px (confirm), 520 px (form), 760 px (catalogue / wide); max height viewport − 48 px; `--panel`, radius 16, `--sh-2` + 1 px `--edge` ring |
| Header | Padding 16 × 18 × 12, bottom hairline `--edge`; title 16 / 700 (no sub-line); close button 28 px on the right |
| Body | Padding 14 × 18 × 16, scrolls inside; fields 14 px apart |
| Footer | Top hairline, padding 12 × 18 × 14, buttons right-aligned, 8–10 px apart: **Cancel** then **Confirm** (primary, or danger fill for destructive) |
| Confirm disabled until valid | The reason is shown beside the buttons ("Choose a reason") |
| What changes | A "Now → After" box above the fields for any change of state |
| Keyboard | Esc closes, Tab stays inside, Ctrl + Enter confirms, focus returns to the button that opened it |

### 17.2 Side drawer

| Part | Spec |
|---|---|
| Size | Right side, full height, 880 px wide (≤ 100 % on small screens), `--sheet`, left radius 16, shadow `-24px 0 64px -12px rgba(0,0,0,.28)` |
| Header | Padding 17 × 24, bottom hairline; **title only** 18 / 700; the drawer's main action as a primary button beside the close button |
| Body | Padding 20 × 24 × 28, scrolls |
| Tabs | Optional segmented switch under the header |
| Motion | Slides in 380 ms, out 340 ms (`--ease-pop`); scrim fades 260 ms |

### 17.3 Menu / popover

`--panel`, radius 12, padding 6, `--sh-2` + 1 px `--edge-2` ring; items 34 px, radius 8, 12.5 px; group label
11.5 / 600 `--ink-3`. Opens 200 ms from its anchor corner.

### 17.4 Toast

Bottom-right, 260–360 px wide, `--panel`, radius 12, padding 12 × 14, `--sh-2` + 1 px `--edge-2` ring;
title 13 / 700 `--ink`, message 12.5 `--ink-2`. Shows ~4 s; never the only place an error is reported.

### 17.5 Tooltip (plain)

For icon buttons and truncated text: the native `title` or a small dark-on-light label 11.5 px, radius 9,
padding 7 × 12, `--sh-2`. Chart tooltips use the card in §16.4.

---

## 18. States

| State | Treatment |
|---|---|
| **Hover** (rows, list items, ghost buttons) | `--hover` wash; clickable cards lift 2 px with an `--accent` ring |
| **Keyboard focus** | 2 px `--accent` outline, offset 2 px (fields: ring + halo, §14.1). Never remove focus without a replacement |
| **Selected** | `--accent-dim` fill (rows, menu items) or a 2 px `--accent` ring (cards) |
| **Pressed** | Moves 1 px down, darker fill |
| **Disabled** | 45–50 % opacity, `not-allowed` cursor, no hover; say why in a tooltip or beside it |
| **Read-only** | Normal text, no field ring, a lock icon where it matters |
| **Empty** | Centred in the card: one sentence 12.5–13 px `--ink-3` ("Nothing waiting."), plus a clear action if there is one ("Clear filters") |
| **Loading** | *New-product standard (the reference loads instantly):* skeleton blocks in `--track` with a slow pulse, or a 6 px dot "Updating…"; never a spinner over finished content |
| **Error** | Status box (§11.5) in Critical with what happened and what to do; field errors under the field |
| **Late / at risk** | 3 px left edge + the deadline in status ink ("Overdue 2h 10m") |
| **Live** | Green blinking dot + "Live · Updated hh:mm:ss"; Pause / Resume button beside it |
| **Edit mode** (customising a page) | Sticky bar with the mode name and Save / Cancel; every movable card gets a 2 px dashed brand outline (55 % at rest, full on hover) and its content dims to 55 % |

---

## 19. Icons

- **Style:** outline icons, 24 × 24 viewBox, stroke `currentColor`, stroke width **2–2.2**, round caps and joins,
  no fills (except dots).
- **Sizes:** 14 px in buttons and chips · 15–16 px in fields and the top bar · 18 px in the menu and tiles ·
  11 px inline (lock, external).
- **Colour:** inherits the text colour; white on brand or status fills.
- **Icon tile:** §11.2. **Chevron** `›` for "opens"; **→** after link text ("View →").
- Never use an icon without a text label or tooltip.

---

## 20. Motion

| Token / value | Use |
|---|---|
| `--ease-pop: cubic-bezier(.22,1,.36,1)` | Popups, drawers, menus — in and out |
| 150 ms ease | Colour, background and border changes (hover) |
| 200 ms `cubic-bezier(.2,.7,.3,1)` | Card lift, search field opening |
| 160–200 ms | Dropdowns, menus (scale .97 → 1 + fade) |
| 300 ms | Popup in (rise 14 px + scale .96 → 1) · out 180 ms |
| 340–380 ms | Drawer slide |
| 500 ms / 300 ms | Chart first draw / update |
| 1.6 s | Live dot blink |

**Reduced motion:** when the system asks for less motion, popups and drawers **cross-fade** (200 ms) instead of
sliding or scaling; hover lifts and pulses stop; nothing ever snaps without a fade.

---

## 21. Responsive behaviour

| Element | Desktop | Tablet (≤ 1300 / ≤ 900) | Phone (≤ 700 / ≤ 520) |
|---|---|---|---|
| Grid | 12 columns | 2 columns, then 1 | 1 column |
| Top bar | All parts | Counters hide (≤ 1180) | Breadcrumb, product name, clock hide; menu, search, bell, profile stay |
| Page header | Title left, actions right | Same | Actions wrap to their own line, full width |
| Card header | Title left, controls right | Same | Controls wrap under the title, full width |
| KPI tiles | One row | 3 per row (total full width) | 2 per row |
| Charts | Columns | Columns or rows | Horizontal rows (34 px per row) when names don't fit |
| Tables | Full | Scroll inside the card | Scroll inside the card; key column first |
| Drawer | 880 px | Full width minus 24 px | Full screen |
| Popup | Centred | Centred | Full width minus 32 px |
| Edit / drag tools | Full | Full | Up, down and hide only |

Touch targets on phone ≥ 40 px. No horizontal page scroll from 360 px up.

---

## 22. Accessibility

- **Contrast:** every text / background pair ≥ **4.5 : 1** (large bold text ≥ 3 : 1), in both skins and every theme.
  White on brand and on the Strong status fills is guaranteed by the theme generator (Appendix B).
- **Colour never alone:** every status has a word, number or icon as well; legends for 2+ series; charts keep a table
  or list view of the same numbers.
- **Keyboard:** everything reachable with Tab, visible focus, Esc closes overlays, focus returns to the opener,
  popups trap focus, moves have button equivalents (no drag-only actions).
- **Screen readers:** icon buttons have labels; counts announce with their meaning ("34 open alerts"); hidden
  labels use a visually-hidden class, not `display:none`.
- **Motion:** honour reduced-motion (§20).
- **Text size:** the five-step text size setting (§6.4) never breaks the layout.

---

## 23. Writing on screen

| Topic | Rule | Example |
|---|---|---|
| Case | Sentence case for everything | "Needs attention", not "NEEDS ATTENTION" |
| Titles | A noun phrase, no sub-line | "Repair cost" |
| Buttons | A verb, short | "Save", "Open report" |
| Numbers | Thousands separators; units after the number | 1,234 · 48 h · ₹19,900 · 98.8% |
| Percent | Same decimals within one list; "< 1 %" for tiny shares | 98.8% · 99.0% |
| Durations | `2h 10m`, `3 d`, `45 min` | "Overdue 2h 10m" |
| Time | 24-hour `hh:mm` (`hh:mm:ss` for live clocks) with the zone | 16:34 IST |
| Dates | `29 Oct` in lists, `29 Oct 2026` in records | |
| Relative time | "9 min ago", "just now" | |
| Empty states | One plain sentence, then the action | "No report matches. Clear search" |
| Confirmations | Say what changes, then the button names the action | "Reset to the default layout?" · **Reset** |
| Errors | What happened + what to do, no codes alone | "Could not save. Check the connection and try again." |
| Tone | Plain, calm, specific; no exclamation marks; no jargon the user did not choose | |

---

## 24. Review checklist

Use this on every new screen.

**Do**

- [ ] Only tokens — no hard-coded colours, radii or shadows.
- [ ] One primary button per view.
- [ ] Titles have no sub-line; facts are in a facts strip.
- [ ] Tables: brand header band with bold white text, white rows, hairline dividers.
- [ ] States shown with a 3 px left edge or a status chip (not both, not a row tint).
- [ ] Status colours used only for state, with a word or number beside them.
- [ ] Count badges are circles; zero hides them.
- [ ] Fields are 36 px (forms) / 32–34 px (toolbars) with the standard focus ring.
- [ ] Charts: track behind bars, dashed grid, tooltip card in the standard order.
- [ ] Checked in day **and** night, in two themes, at 1440 / 1024 / 390 px, with the keyboard.
- [ ] Empty, loading and error states designed.

**Don't**

- [ ] No UPPERCASE labels or letter-spaced caps.
- [ ] No grey table fill, no boxed tables.
- [ ] No status colour as decoration; no green for the brand.
- [ ] No white text on bright status colours (use the Strong value).
- [ ] No new component variant when one exists here.
- [ ] No horizontal page scroll on phone.
- [ ] No drag-only interaction, no hover-only information.

---

## Appendix A — Token sheet (copy-paste)

Night is the base; day overrides it under `[data-view="day"]`. Add `data-view="day"` to `<html>` for the day skin.

```css
/* ── Night (base) ───────────────────────────────────────────────────── */
:root{
  color-scheme:dark;
  /* surfaces */
  --void:#0E1018; --panel:#161925; --panel-2:#1E2233; --card:#1E2232; --sheet:#161925;
  --edge:#2B3145; --edge-2:#3D4560; --rule:rgba(61,69,96,.55); --track:#262B3E; --gauge-track:#232838;
  /* text */
  --ink:#F4F5F9; --ink-2:#C9CCD9; --ink-3:#8E93A8; --on-solid:#FFFFFF;
  /* brand (Blue) */
  --accent:#6B93FF; --accent-dim:#1A2647; --accent-bg:rgba(107,147,255,.16);
  --btn-pri:#3068FC; --btn-pri-h:#4377FF; --btn-pri-a:#2558E0; --btn-pri-ink:#FFFFFF; --btn-pri-glow:rgba(67,119,255,.35);
  --btn-sec-bd:#4C72E0; --btn-sec-bg:rgba(48,104,252,.16); --btn-sec-h:rgba(48,104,252,.26); --btn-sec-ink:#B8CBFF;
  --btn-ring:rgba(107,147,255,.45);
  /* status: solid · ink · tint · strong (white text) */
  --p1:#F04452; --p2:#FF810E; --p3:#00B4F8; --ok:#7DD590; --risk:#FDBA1A; --gap:#8A7CFB; --idle:#A3A8B8;
  --ink-p1:#FF8A95; --ink-p2:#FFAE66; --ink-p3:#5CCFFA; --ink-ok:#8BDB9E; --ink-risk:#FFD25E; --ink-gap:#A99EFF; --ink-idle:#B3B7C6;
  --tint-p1:#39202C; --tint-p2:#3B2A21; --tint-p3:#123247; --tint-ok:#263736; --tint-risk:#3B3323; --tint-gap:#292947; --tint-idle:#2D303D;
  --p1-s:#D63343; --p2-s:#C2410C; --p3-s:#0077B6; --ok-s:#23863F; --gap-s:#6550E0; --idle-s:#6B7080;
  /* flow (process stages) */
  --f-done:#7DD590; --f-prog:#00B4F8; --f-asg:#6B93FF; --f-risk:#FDBA1A; --f-warn:#FF810E; --f-late:#F04452;
  --f-wait:#A3A8B8; --f-gap:#8A7CFB; --f-na:#343A4F;
  /* categories (both skins) */
  --cat-red:#E03131; --cat-violet:#7C3AED; --cat-pink:#D6336C; --cat-orange:#E8590C; --cat-cyan:#1098AD;
  --cat-amber:#F08C00; --cat-indigo:#4263EB; --cat-blue:#1C7ED6; --cat-teal:#0CA678; --cat-lime:#66A80F;
  --cat-brown:#9C6644; --cat-green:#2F9E44; --cat-grey:#868E96; --cat-deep:#0C8599;
  /* interaction */
  --hover:rgba(255,255,255,.04); --sel:rgba(107,147,255,.14); --scrim:rgba(5,6,12,.62);
  /* segmented switch */
  --seg-edge:#3D4560; --seg-track:#0F1220; --seg-on:#272C40;
  /* shape */
  --r-panel:16px; --r-card:12px; --r-ctl:10px; --r-chip:6px;
  --sh-card:0 1px 2px rgba(0,0,0,.25);
  --sh-1:0 1px 2px rgba(0,0,0,.30), 0 8px 24px -10px rgba(0,0,0,.45);
  --sh-2:0 4px 12px rgba(0,0,0,.35), 0 24px 56px -16px rgba(0,0,0,.6);
  /* type */
  --f-ui:'Manrope','Segoe UI',system-ui,sans-serif;
  --f-mono:'Roboto Mono','Consolas',monospace;
  /* layout and motion */
  --top-h:60px;
  --ease-pop:cubic-bezier(.22,1,.36,1);
}

/* ── Day ────────────────────────────────────────────────────────────── */
:root[data-view="day"]{
  color-scheme:light;
  --void:#F3F5F8; --panel:#FFFFFF; --panel-2:#FFFFFF; --card:#F4F6F9; --sheet:#FFFFFF;
  --edge:#E8EBF0; --edge-2:#D3D8E1; --rule:#EDF0F4; --track:#E9EDF2; --gauge-track:#E9EDF2;
  --ink:#101328; --ink-2:#3D4256; --ink-3:#656A7D;
  --accent:#3068FC; --accent-dim:#EEF3FF; --accent-bg:rgba(48,104,252,.10);
  --btn-pri:#3068FC; --btn-pri-h:#2558E0; --btn-pri-a:#1F4FD1; --btn-pri-ink:#FFFFFF; --btn-pri-glow:rgba(48,104,252,.30);
  --btn-sec-bd:#3068FC; --btn-sec-bg:#EEF3FF; --btn-sec-h:#E0E9FF; --btn-sec-ink:#2D5BD8; --btn-ring:rgba(48,104,252,.35);
  --ink-p1:#C8202F; --ink-p2:#A3540C; --ink-p3:#1A7391; --ink-ok:#23773A; --ink-risk:#8C6200; --ink-gap:#5A47E6; --ink-idle:#5E6378;
  --tint-p1:#FEEEEF; --tint-p2:#FFF2E6; --tint-p3:#E6F7FD; --tint-ok:#ECF8EF; --tint-risk:#FFF7E1; --tint-gap:#F2F0FF; --tint-idle:#F1F2F5;
  --f-asg:#3068FC; --f-na:#E2E5EB;
  --hover:rgba(16,19,40,.035); --sel:rgba(48,104,252,.08); --scrim:rgba(16,19,40,.32);
  --seg-edge:#C9CFDA; --seg-track:#EBEEF3; --seg-on:#FFFFFF;
  --sh-card:0 1px 2px rgba(16,19,40,.04);
  --sh-1:0 1px 2px rgba(16,19,40,.04), 0 6px 20px -8px rgba(16,19,40,.08);
  --sh-2:0 4px 12px rgba(16,19,40,.06), 0 24px 48px -16px rgba(16,19,40,.16);
}

/* ── Base ───────────────────────────────────────────────────────────── */
*{box-sizing:border-box}
body{margin:0;background:var(--void);color:var(--ink);font:400 13px/1.4 var(--f-ui);-webkit-font-smoothing:antialiased}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
*{scrollbar-width:thin;scrollbar-color:var(--edge-2) transparent}
@media (prefers-reduced-motion:reduce){*{animation-duration:.2s !important;transition-duration:.2s !important}}
```

### Core component snippets

```css
/* card */
.card{background:var(--panel);border-radius:var(--r-panel);box-shadow:var(--sh-1)}
:root:not([data-view]) .card{box-shadow:var(--sh-1),inset 0 0 0 1px var(--edge)}
.card > header{display:flex;align-items:center;gap:12px;padding:16px 20px 12px}
.card > header h2{margin:0;font-size:15px;font-weight:700;letter-spacing:-.01em}
.card > .body{padding:0 20px 20px}

/* buttons */
.btn{height:34px;padding:0 14px;border-radius:var(--r-ctl);border:1px solid var(--edge-2);background:var(--panel);
  color:var(--ink-2);font:600 12.5px var(--f-ui);display:inline-flex;align-items:center;gap:6px;cursor:pointer;
  transition:background .15s,border-color .15s,color .15s,box-shadow .15s,transform .1s}
.btn:hover{border-color:var(--ink-3);color:var(--ink)}
.btn:active{transform:translateY(1px)}
.btn:focus-visible{outline:2px solid var(--btn-ring);outline-offset:2px}
.btn.primary{border-color:transparent;color:var(--btn-pri-ink);
  background:linear-gradient(135deg,var(--pri-g1,var(--btn-pri)),var(--pri-g2,var(--btn-pri)))}
.btn.primary:hover{filter:brightness(1.08);box-shadow:0 4px 12px -4px var(--btn-pri-glow)}
.btn.secondary{border-color:var(--btn-sec-bd);background:var(--btn-sec-bg);color:var(--btn-sec-ink)}
.btn.danger{color:var(--ink-p1)} .btn.danger:hover{border-color:var(--p1);background:var(--tint-p1)}
.btn:disabled{opacity:.5;cursor:not-allowed;filter:none;box-shadow:none}

/* field */
.field{height:36px;padding:0 12px;border:0;border-radius:var(--r-ctl);background:var(--panel);color:var(--ink);
  font:500 12.5px var(--f-ui);box-shadow:inset 0 0 0 1px var(--edge-2);transition:box-shadow .15s}
.field:hover{box-shadow:inset 0 0 0 1px var(--ink-3)}
.field:focus{outline:0;box-shadow:inset 0 0 0 1.5px var(--accent),0 0 0 3px var(--accent-bg)}

/* table */
.table{width:100%;border-collapse:collapse}
.table th{padding:10px 12px;text-align:left;white-space:nowrap;font:700 12px var(--f-ui);color:var(--btn-pri-ink);
  background:linear-gradient(180deg,var(--pri-g1,var(--btn-pri)),var(--pri-g2,var(--btn-pri)))}
.table th:first-child{border-radius:10px 0 0 10px} .table th:last-child{border-radius:0 10px 10px 0}
.table td{padding:12px;font-size:12.5px;color:var(--ink-2);border-bottom:1px solid var(--rule)}
.table td.num,.table th.num{text-align:right;font-variant-numeric:tabular-nums}
.table tbody tr:hover td{background:var(--hover)}
.table tbody tr.is-critical td:first-child{box-shadow:inset 3px 0 0 var(--p1)}
.table tbody tr.is-high td:first-child{box-shadow:inset 3px 0 0 var(--p2)}

/* status chip */
.chip{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:var(--r-chip);
  font:600 12px/22px var(--f-ui);white-space:nowrap}
.chip.critical{background:var(--tint-p1);color:var(--ink-p1)}
.chip.high{background:var(--tint-p2);color:var(--ink-p2)}
.chip.info{background:var(--tint-p3);color:var(--ink-p3)}
.chip.success{background:var(--tint-ok);color:var(--ink-ok)}
.chip.caution{background:var(--tint-risk);color:var(--ink-risk)}
.chip.special{background:var(--tint-gap);color:var(--ink-gap)}
.chip.neutral{background:var(--tint-idle);color:var(--ink-idle)}

/* count badge */
.badge{box-sizing:border-box;display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 2px;
  border-radius:999px;background:var(--p1-s);color:#fff;font:700 11px/1 var(--f-ui);font-variant-numeric:tabular-nums}

/* segmented switch */
.seg{display:inline-flex;gap:2px;height:34px;padding:3px;border-radius:var(--r-ctl);background:var(--seg-track);
  box-shadow:inset 0 0 0 1px var(--seg-edge)}
.seg button{height:28px;padding:0 10px 0 12px;border:0;border-radius:7px;background:none;color:var(--ink-3);
  font:600 12.5px var(--f-ui);cursor:pointer}
.seg button[aria-pressed="true"]{background:var(--seg-on);color:var(--ink);font-weight:700;
  box-shadow:0 0 0 1px rgba(16,19,40,.10),0 1px 3px rgba(0,0,0,.12)}

/* meter */
.meter{height:8px;border-radius:4px;background:var(--track);overflow:hidden}
.meter > i{display:block;height:100%;border-radius:4px;
  background:linear-gradient(90deg,var(--pri-g1,var(--btn-pri)),var(--pri-g2,var(--btn-pri)))}
.meter.critical > i{background:var(--p1)} .meter.high > i{background:var(--p2)} .meter.success > i{background:var(--ok)}
```

---

## Appendix B — Theme generator

Blue uses the token values above. Every other theme is computed from one base colour `B` (and, for gradients, two
stops) so text stays readable. `fit(c, bg, min, toward)` moves colour `c` toward `toward` in 2 % steps until its
contrast with `bg` is at least `min`.

| Token | Day | Night (panel `#161925`) |
|---|---|---|
| `--btn-pri` | `fit(B, white, 4.5, black)` | same |
| `--btn-pri-h` | `--btn-pri` mixed 12 % toward black | `--btn-pri` mixed 10 % toward white |
| `--btn-pri-a` | `--btn-pri` mixed 22 % toward black | same |
| `--btn-pri-glow` | `B` at 35 % | same |
| `--accent` | `--btn-pri` | `fit(B, panel, 4.5, white)` |
| `--accent-dim` | `B` mixed 90 % toward white | `B` mixed 80 % toward panel |
| `--accent-bg` | `B` at 12 % | `B` at 16 % |
| `--hover` / `--sel` | `B` at 7 % / 14 % | `B` at 8 % / 18 % |
| `--btn-sec-bd` / `-ink` | `--btn-pri` | `B` mixed 30 % toward panel / readable light tint |
| `--btn-sec-bg` / `-h` | `B` mixed 94 % / 88 % toward white | `B` at 20 % / 32 % |
| `--btn-ring` | `B` at 38 % | `--accent` at 45 % |
| `--pri-g1` → `--pri-g2` | Gradient themes: each stop `fit(stop, white, 3, black)` (bold white text stays readable); solid themes: both = `--btn-pri` | same |

Status, category, surface and ink tokens are **never** touched by a theme.
