# Frontend quality review — migrate-page-home

**Verdict: PASS**

Reviewer: `frontend-reviewer` (read-only) plus deterministic checks.
Date: 2026-12-08.

## Deterministic checks

- `pnpm typecheck` — pass
- `pnpm lint` — pass (`--max-warnings=0`)
- `pnpm test` — pass (54 files, 275 tests, 1 pre-existing skip)
- `pnpm build` — pass (static export)

No BLOCKER or HIGH findings remain.

## Summary

The Início screen is implemented in the expected layers: the container reads via
`useHomeView` → `buildHomeView` → pure `core/domain/home.ts`, blocks stay
presentational, and the Chart.js canvas is client-only with a lazy `import()` in
`useEffect`. KPI math, indicator status thresholds, delinquency gaps, budget and
revenue/expense series, and period defaults/normalization are pure and covered by
colocated specs. The shell routes the `home` tab while keeping the default
`despesas` placeholder and the pricing route intact. Chart.js is pinned exactly to
4.4.7.

The first review returned a HIGH for a spec/implementation mismatch on the
Setembro fallback. It was resolved by correcting the spec/design to the legacy
`ACTIVE_MONTHS.at(-1) || "Setembro"` guard (Setembro only for an empty active-month
list) and adding a tested `defaultEndIndex` helper. The re-review returned PASS.

## Findings

| Severity | File | Finding | Resolution |
| --- | --- | --- | --- |
| HIGH | `specs/home-page/spec.md`, `src/containers/home-page/period.ts` | Spec required Setembro when no active month was later than Janeiro, but implementation/legacy keep Janeiro. | Fixed: spec/design corrected to the legacy empty-list fallback; `defaultEndIndex` tested for Janeiro-only (Janeiro), Jan–Jun (5), and empty (Setembro). |
| MEDIUM | `src/containers/home-page/home-page.tsx`, `period.ts` | Auto end could fall below a user-fixed start after the active-month list shrank, showing a reversed period. | Fixed: added `effectiveEndIndex` clamping the auto end to at least `start`, with a `period.spec.ts` case for the shrink scenario. |
| MEDIUM | `src/blocks/home-indicators/home-indicators.tsx` | `*-600` status colors were below WCAG AA contrast at `text-xs`. | Fixed: darkened to `emerald-700`/`amber-700`/`red-700`. |
| MEDIUM | `src/containers/home-page/home-page.tsx`, `src/blocks/home-chart-panel/home-chart-panel.tsx` | Two "Abrir análise ↗" buttons shared an accessible name. | Fixed: added `actionAriaLabel` and distinct names per panel. |
| MEDIUM | `src/containers/home-page/period.ts` | Select normalization handlers were not unit-tested. | Fixed: extracted pure `applyStartChange`/`applyEndChange` and added specs for both directions. |
| LOW | `src/containers/home-page/home-page.tsx` | No page-level `h1`. | Fixed: added a visually hidden `h1` "Início" (legacy has no visible home heading). |
| LOW | `src/containers/home-page/period.ts` | `FALLBACK_END_INDEX = 8` magic number. | Fixed: derived from `MONTHS.indexOf("Setembro")`. |
| LOW | `src/components/chart-canvas/chart-canvas.tsx` | Axis ticks use `M`/`K` and dot decimals instead of Intl. | Accepted as legacy parity: `renderHome()` uses `toFixed(1)+"M"`, `Math.round(v/1000)+"K"`, `${v}%`. |
| LOW | `src/state/app-data/home.ts`, `src/core/domain/home.ts` | Managerial monthly expenses are aggregated twice (totals and chart). | Accepted: both use the same pure helpers and are covered by identical seed assertions; can be consolidated later without behavior change. |
| LOW | `src/blocks/home-chart-panel/chart-models.ts` | Delinquency series order (line then bar) differs from the design prose. | Accepted as legacy parity: the legacy datasets are also line first, then bar. |

## Parity notes

Verified against the legacy `#page-home`, `initializeHomeFilters()`, and
`renderHome()`:

- Default period: Janeiro through the last active month, Setembro only for an
  empty active-month list; legacy select mutation on reversed changes.
- KPIs: positive-only revenue sum, managerial expenses with financing movements
  excluded, result = revenue − expenses, null margin without positive revenue,
  and the "Aguardando"/"—"/"Sem faturamento comparável" fallbacks.
- Indicators: latest snapshot, first five finite rows, solvency normalized and
  shown as `%`, others as `x`, and the Adequado/Crítico/Atenção thresholds.
- Delinquency: returned-value bars and rate line, null gaps for months without
  records or zero deposited.
- Charts: legacy colors (`#0f4c5c`, `#8ecae6`, `#245b8f`), legend top, compact
  tick formatting, rate axis on the right.
- Formatting: `formatCurrency` (0 dp), `formatPercent` (1 dp), `formatNumber`
  (2 dp), month labels via `slice(0, 3)`.
- Shortcuts map to `despesas`, `orcamento`, `indicadores`, and `cheques` through
  the shell without a URL change.

## Remaining manual checks

- Browser visual side-by-side of the three charts (draw order, legend, dual axis).
- Import-refresh recompute while Início is open and keyboard/screen-reader walkthrough.
