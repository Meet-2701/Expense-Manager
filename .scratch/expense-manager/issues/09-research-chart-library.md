# Research: chart library choice

Type: research
Status: resolved
Blocked by: —

## Question

Which charting library best fits a mobile-first Next.js expense dashboard needing a 12-month trend and a category breakdown, with Tailwind theming and dark mode?

## Answer

Resolved 2026-12-08. Full brief with sources: [research/chart-library.md](../research/chart-library.md).

**Recharts v3 via shadcn/ui charts.** Themes straight off CSS variables for dark mode, ships ARIA/keyboard support in v3 (`accessibilityLayer`), and a 12-month × ~10-category dataset is far below SVG perf limits. Runner-up: Chart.js (smaller, better touch) if payload ever matters. Gotchas to carry into the build: explicit chart parent height, `next/dynamic` with `ssr: false`, and tooltip animation off on mobile.
