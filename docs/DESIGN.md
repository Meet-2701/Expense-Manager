# Design — Khata

The app is a quiet ledger. One person, one screen, an amount that matters. Every surface recedes so the number can be read at arm's length, one-handed, in a shop queue.

## Direction

**Calm, precise, numbers-first.** The layout is a ledger page, not a dashboard: hairline rules, aligned right-hand figures, and generous vertical space. Nothing is boxed unless it must be touched. Money direction is the only place saturated colour appears.

## Colour

Six tokens, defined in `src/app/globals.css` under `@theme`, overridden under `html.dark`.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `paper` | `#f1f5f2` | `#0c1113` | page ground, cool off-white (not cream) |
| `surface` | `#fbfcfb` | `#131a1c` | the one raised thing on a page (form card) |
| `ink` | `#101614` | `#e8eeeb` | type, primary button |
| `muted` | `#64716b` | `#8d9c95` | labels, secondary figures |
| `rule` | `#d7dfd9` | `#24302e` | 1px hairlines — the ledger ruling |
| `give` | `#9d2430` | `#e2737c` | money out |
| `get` | `#0f6449` | `#56c092` | money in |
| `accent` | `#1b3355` | `#9fb9e2` | links, focus ring |

Deliberate omissions: no cream `#F4F1EA`, no terracotta accent, no acid green, no drop shadows outside the form card, no gradients.

## Type

One family: **Schibsted Grotesk** (400 / 500 / 600), loaded through `next/font/google` as `--font-schibsted`.

- Scale: 54px hero figure · 26px page title · 17px row figure · 15px row title · 13px body/labels · 12px captions.
- All figures use `tabular-nums` so columns line up.
- Tracking tightens as size grows: `-0.035em` at 54px, `-0.02em` at 26px, neutral below 16px.
- Line length stays under ~65ch; the app column is capped at 620px.

## Layout

```
mobile                          desktop
┌──────────────────────┐        ┌──────────────────────────────┐
│ Khata          ☾     │        │ Khata   Months Add Analysis ☾│
│                      │        │                              │
│ December 2026        │        │      December 2026           │
│ ₹19,872              │        │      ₹19,872                 │
│ saved this month     │        │      saved this month        │
│ ─────────────────    │        │      ─────────────────       │
│ ● Out ₹28,801 ● In … │        │      ● Out … ● In …          │
│                      │        │                              │
│ Earlier months       │        │      Earlier months          │
│ November 2026  +₹…   │        │      November 2026      +₹…  │
│ October 2026   +₹…   │        │      October 2026       +₹…  │
├──────────────────────┤        └──────────────────────────────┘
│ Months  Add  Analysis│
└──────────────────────┘
```

- Mobile: single column, 20px gutters, fixed bottom tab bar, 64px tall.
- Desktop: same column, centred and capped at 620px; the tab bar is replaced by text links in the header.
- Alignment is left for content, right for figures. Nothing is centred except empty states and the saved confirmation.

## Structure encodes meaning

- A **month row** is a ledger line: name and its two directions on the left, net on the right, separated by a hairline. No cards, no shadows.
- The **direction toggle** is the only filled control in the form, and it fills with `give` or `get` — colour means direction, never decoration.
- The **analysis** figures sit in a three-column ruled strip (Out / In / Net), then a ranked bar chart. Rank order is the information; a donut would hide it.
- Charts: category bars, single series, values labelled at the end of each bar. No legends, no gridlines, no tooltips on the default view.

## Motion

One orchestrated moment, not many:

- The entry form card settles in with a 160ms `opacity` + 6px rise on mount.
- Bars render without animation (scrub lag on mobile).
- Everything else is a colour or opacity transition at 150ms.
- `prefers-reduced-motion` collapses all of it.

## Deferred

- Chart library: the category breakdown is a Recharts bar chart now; a trend chart would reuse it. If the analysis view ever grows a 12-month trend, keep Recharts and add it there.
- Tokens will move into `@theme` extensions only; no component-level colour literals.
