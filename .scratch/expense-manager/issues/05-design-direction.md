# Design direction and tokens

Type: prototype
Status: resolved
Blocked by: —

## Question

Turn the locked direction — **"calm, precise, numbers-first"**, responsive on mobile and desktop, real dark mode, red/green reserved for money direction — into a chosen, buildable design.

The user delegated the choice to the agent ("choose by yourself"), so the agent decides between variants and presents the winner rather than asking the user to pick blind.

Build **two concrete variants** of the same three screens:

1. the month list,
2. the entry form (give/get, amount, category, note, date),
3. the analysis view (category breakdown).

For each variant, decide and show: typeface(s) and type scale, palette (6 named hex values, light + dark), layout/alignment, and motion. Judge both against the `frontend-design` skill's calibration list, then lock the winner's tokens in `DESIGN.md` at the repo root.

Consult the `prototype` and `frontend-design` skills. The deliverable is a running prototype plus `DESIGN.md`, not a mockup image.

## Answer

Chosen: **the ledger page**. A second direction — dashboard cards, a summary strip of tiles, chart-led analysis — was weighed and rejected: it adds chrome around figures instead of letting the figures be the chrome, and it reads like a generic finance app rather than a personal khata.

Delivered as a running prototype (not a mockup) plus `DESIGN.md`:

- **Type** — Schibsted Grotesk via `next/font/google`, scale 54/26/17/15/13/12px, `tabular-nums` everywhere figures align.
- **Palette** — six roles (`paper`, `surface`, `ink`, `muted`, `rule`, `give`, `get`, plus `accent` for links/focus), light + real dark mode, defined in `app/globals.css` under `@theme`. Saturated colour only encodes money direction.
- **Layout** — one 620px column on desktop, 20px gutters and a 64px bottom tab bar on mobile; hairline rules instead of cards; figures right-aligned.
- **Motion** — a single 160ms settle on the form card, 150ms colour/opacity transitions otherwise, bars render without animation; `prefers-reduced-motion` collapses it.
- **Screens** — month list (`/`), entry form (`/add`), analysis (`/analysis`), plus the month detail (`/month/[key]`) that the ledger direction made necessary.

Tokens live in `DESIGN.md`; no component-level colour literals.
