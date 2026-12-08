# Chart library facts

Captured 2026-12-08 by a delegated research run against official docs. Reference for chart choice and its gotchas.

All six require `'use client'` in Next.js App Router for interactive charts/tooltips/sizing.

| Library | Version & Maintenance | Bundle / Tree-Shaking | Tailwind + CSS Vars | Mobile Touch | Accessibility |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Recharts** | `v3.11.x`; very active | ~105–170 kB gz (D3 sub-modules); partial tree-shaking | SVG accepts `var(--*)` natively | Adequate; needs touch tuning to avoid sticky tooltips | `accessibilityLayer` on by default in v3 (ARIA + keyboard nav) |
| **shadcn/ui Charts** | Recharts v3 + Tailwind v4 copy-paste; active | Same as Recharts + negligible local wrapper | Best fit: `ChartConfig` maps `--chart-1..5` for `.dark` | Inherits Recharts | Inherits Recharts v3 default a11y |
| **Tremor** | `@tremor/react` `3.18.7` (stagnant, React 18 peers); **Tremor Raw** (TW v4, slowed post-2025 Vercel acqui-hire) | Recharts-based (Raw targets Recharts v2) | Tailwind-first, more opinionated than custom CSS vars | Inherits Recharts | Radix UI + Recharts |
| **visx** | `v4.0.0` (React 18/19 ready); modernized, moderate cadence | Smallest: modular `@visx/*` primitives, clean tree-shaking | SVG + HTML tooltips pair cleanly with `var(--*)` | DIY via `@visx/event` `localPoint` + `onTouchMove` | DIY (manual ARIA/sr-only tables) |
| **Apache ECharts** (`echarts-for-react`) | `echarts` `v6.1.x` + wrapper `v3.1.0`; healthy/active | >350 kB gz full; ~100–170 kB gz via `echarts/core` + `lib/core` | Built-in `dark` theme; Canvas resists live CSS vars | Best native gestures, `media` queries, touch scrubbing | Strong WAI-ARIA + decal patterns via `AriaComponent` |
| **Chart.js** (`react-chartjs-2`) | `chart.js` `v4.6.3` + wrapper `v6.0.0`; healthy/active | ~68 kB gz + ~1 kB wrapper; strict opt-in `ChartJS.register` | Poor: Canvas cannot read CSS vars (needs `getComputedStyle`) | Smooth built-in `touchstart`/`touchmove` (`mode:'index', intersect:false`) | Weak (Canvas bitmap; needs fallback HTML table/ARIA) |

## Recommendation

- **Best pick: shadcn/ui Charts (on Recharts v3).** Ideal for a 3-chart personal-expense dashboard (12-month line/bar, category donut/horizontal bar, grouped budget-vs-actual bars). You own the thin wrapper code, dark mode works zero-config via CSS variables (`:root` / `.dark`), Recharts v3 gives keyboard/ARIA accessibility out of the box, and the dataset size (12 months, ~10 categories) won't hit SVG perf limits.
- **Runner-up: Chart.js (`react-chartjs-2` v6).** Pick this if mobile JS payload and 60fps touch-scrubbing trump styling ergonomics. Strict tree-shaking keeps it lighter (~69 kB gz), and Canvas touch interaction feels snappier on low-end phones — at the cost of bridging CSS variables manually and adding screen-reader fallbacks.
- Skip Tremor (slowed maintenance); ECharts is overkill for 3 simple charts; visx v4 is high-effort unless you want bespoke visuals.

## Production gotchas (Next.js App Router + dark mode)

1. **`ResponsiveContainer` sizing:** missing explicit parent height triggers `width(0)/height(0)` warnings and collapsed charts. Always set `h-*`, `min-h-*`, or `aspect-*` on `ChartContainer` — or use Recharts v3.3+'s native `responsive` prop directly on `<BarChart>`/`<LineChart>` with CSS `aspectRatio`.
2. **Hydration warnings:** server renders lack viewport size. Lazy-load chart components with `next/dynamic(..., { ssr: false })` and a matching fixed-height skeleton to prevent CLS and hydration mismatches.
3. **Mobile tooltip performance:** disable animations (`isAnimationActive={false}`) on tooltips/series to eliminate scrub lag; add `touch-pan-y` (preserve vertical scroll) or `touch-none` (allow horizontal scrubbing) on chart containers.
4. **Dark-mode theming:** in Recharts v3 + Tailwind v4, pass `var(--chart-1)` directly (don't double-wrap `hsl(var(--chart-1))` if tokens hold full `oklch()`/`hsl()` values). For Canvas libraries (Chart.js/ECharts), re-read CSS variables via `getComputedStyle` and call `update()` on theme toggles.

## Sources

- Recharts v3 & `responsive` prop: https://recharts.org · https://github.com/recharts/recharts
- shadcn/ui Charts: https://ui.shadcn.com/docs/components/chart
- Tremor / Raw: https://github.com/tremorlabs/tremor
- visx v4: https://github.com/airbnb/visx
- Apache ECharts v6 & wrapper: https://echarts.apache.org · https://github.com/hustcc/echarts-for-react
- Chart.js v4 & `react-chartjs-2`: https://www.chartjs.org/docs/latest/ · https://react-chartjs-2.js.org
