# Frontend Quality Review

- **Change**: migrate-page-indicators
- **Date**: 2026-12-12
- **Checks**: typecheck PASS · lint PASS · test PASS (101 files, 470 passed / 1 skipped) · build PASS
- **Verdict**: PASS

# Frontend Review — `migrate-page-indicators`

**Verdict: PASS**

## Summary

The change implements the Indicadores screen with the legacy structure, copy, filters,
history tabs, and managerial panels. The initial review found one HIGH and three
MEDIUM items; all actionable items were fixed. The monthly-movement insight now
includes indicators without a minimum target, matching the spec scenario. The history
toggle no longer exposes incomplete tab semantics (it uses `role="group"` and
`aria-pressed`). Managerial KPI tones, note lines, and both singular/plural comparison
wordings are now asserted, and the empty-insight assertion checks real titles. Two
items were accepted by design: the solvency "Meta não definida" insight (legacy-identical
`indicatorSnapshot`/`renderExecutiveIndicatorInsights`, documented in the seed spec) and
`historyMode` inside `IndicatorsFilters` (required by `design.md`). The design artifact
was corrected to record the legacy `pontos percentualis` typo that the implementation
preserves. No BLOCKER, HIGH, or MEDIUM findings remain.

## Findings

| Severity | File:line                                         | Problem                                                                                                                                   | Evidence                                                                                                 | Fix                                                                                |
| -------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| LOW      | `src/state/app-data/indicators.ts:96-101,592-607` | `IndicatorsFilters.historyMode` is threaded through the hook but not read by `buildIndicatorsView`; both history tables are always built. | `design.md` explicitly lists `historyMode` in `IndicatorsFilters`; the container owns the selected mode. | Accepted by design; no change. Optionally move mode selection into the view later. |

## Parity notes

Checks that passed against the legacy reference:

- **KPIs**: five canonical cards, value `—` for missing data, solvency `%`
  normalization, goal/weekly/monthly/reading note lines and accent tones match
  `renderIndicators()`/legacy card markup; the seed `Meta gerencial ≥ 100%` /
  `Meta atingida` solvency reading is covered.
- **Filters**: `Indicador no gráfico` over the five canonical indicators (seed
  descriptive ids resolved by normalized name), `Janela semanal` 8/12/24/52 defaulting
  to 12, invalid selection fallback to the first indicator.
- **Trend**: `snapshot.history.slice(-range)`, solvency normalization, dashed
  `Meta mínima`/`Meta máxima` bands (`dash: [6,5]`, `#ffff8d`/`#16856b`), measurement
  `#2878bd`, `beginAtZero: false`, and `dd/MM/yy` UTC labels.
- **Insights**: legacy order, thresholds, titles, `slice(0, 4)` cap, monthly
  largest-movement wording, and the preserved `pontos percentualis` / `ponto
percentual` rule.
- **History**: `Semanal`/`Mensal` defaulting to monthly, five canonical columns,
  descending weekly rows capped at 24, `dd/MM/yy` and month labels, `—` for missing
  values, solvency `%`, and both legacy empty labels.
- **Managerial**: months with `revenue > 0` (not `ACTIVE_MONTHS`), latest-default and
  invalid-selection fallback, both pressure KPI notes/tones, percent chart series,
  ordered decision insights capped at four, and `Sem base para análise.` empty state.
- **Formatting**: `formatCurrency` (0), `formatNumber` (2), `formatPercent` (1), and
  `value || 0`/`safeDivide` semantics preserved.
- **Architecture/data flow**: blocks/containers import no `@/core/domain`; derivation
  lives in `state`/`core/domain`; the container is the single client owner of filter,
  tab, and month state; no `localStorage`/`document`/`window` during render; no new
  dependencies; `ChartCanvas` remains the only charting surface.
- **Accessibility**: `h1`→`h2` order, labeled selects, `role="group"` + `aria-pressed`
  history toggle, canvas `role="img"` + sr-only summary, table scope headers and
  empty-state rows.

Still pending (documented, not a code defect): task 7.5 manual side-by-side visual
parity against the legacy file — five KPI cards/notes, both filters, target bands,
executive insights, weekly/monthly tabs, managerial month select/KPIs/chart/insights,
insight caps, and post-import refresh with a real workbook.
