## Why

The shell, provider, pure domain, and Início screen landed in earlier changes, but
the Inadimplência (`cheques`) tab still renders the generic placeholder. The
legacy page is the analytical drilldown behind Início's delinquency chart: it
turns deposited/returned creditor data into period KPIs, monthly evolution,
managerial alerts, concentration, risk ranking, and a recurring-creditor
drilldown. Leaving it as a placeholder keeps another mandatory screen unavailable.

## What Changes

- Add the Inadimplência screen for the `cheques` tab, replacing its placeholder
  with the legacy "Cheques devolvidos" page: page heading and description,
  period/creditor/risk filters, four KPI cards, monthly evolution chart with a
  trend pill, managerial reading insights, concentration chart with a risk legend,
  risk ranking table, and the recurring-creditor dialog.
- Own the page filters in a client container: month selects are built from the
  months present in delinquency data and default to the first and last available
  months; the creditor select lists every creditor sorted by name; the risk select
  uses the legacy buckets (all, ≤ 3%, > 3% to 5%, > 5%). The analysis range uses
  the legacy `ACTIVE_MONTHS` slice between the selected indexes.
- Reuse existing pure helpers (`buildDelinquencyRecords`,
  `buildDelinquencyMonthlySeries`, `aggregateDelinquencyCreditors`,
  `isRecurringCreditor`, `delinquencyTotals`, and `delinquencyRisk`) and add only
  the missing page-specific derivations: available months/creditor options, risk
  filtering, month-over-month trend, insight models, concentration/ranking
  projections, and the recurring summary/detail.
- Render two charts through the existing client-only `ChartCanvas`: the monthly
  returned-value bars plus return-rate line on a dual axis, and the horizontal
  top-seven creditor concentration bars colored by risk bucket. Extend
  `ChartCanvas` with optional horizontal orientation, legend visibility,
  per-bar colors, and bar thickness so the existing vertical charts keep working.
- Preserve legacy pt-BR labels, KPI notes, trend wording ("Melhora", "Alta",
  "Deterioração", "Sem comparação mensal válida"), insight wording, empty states,
  risk labels (Controlado/Atenção/Crítico), table columns, and Intl formatting:
  `formatCurrency` (0 decimals) for KPI/insight text, `formatCurrencyDetailed`
  (2) for the ranking and chart tooltips, and `formatPercent` (1).
- Make the recurring KPI and dialog accessible: the KPI is actionable only when
  the recurring count is greater than zero, the dialog traps initial focus and
  closes on Escape/backdrop/close button, and rows support Enter/Space.
- **Non-goals**: no data editing, new delinquency calculations or thresholds, new
  charts, redesign, exports, changes to the import/parsing pipeline, persistence,
  seed, or the other six screens.

## Capabilities

### New Capabilities

- `delinquency-page`: the Inadimplência screen — available-month and creditor
  filters, risk-band filtering, period KPIs, monthly evolution and trend, insight
  cards, creditor concentration and ranking, recurring-creditor drilldown, empty
  states, and readings derived from the imported provider data.

### Modified Capabilities

<!-- None. Existing domain, persistence, and app-shell tab contracts are consumed unchanged. -->

## Impact

- New code: `src/containers/delinquency-page/` (screen container and filter state),
  `src/blocks/` for filters, KPIs, trend panel, insights, concentration, ranking,
  and recurring dialog, `src/state/app-data/delinquency.ts` with a spec,
  `src/hooks/delinquency.ts`, and page-specific pure helpers added to
  `src/core/domain/delinquency.ts` plus specs.
- Modified: `src/components/chart-canvas/` gains additive props for horizontal
  bars, hidden legends, per-bar colors, and bar thickness (used by the new
  concentration chart); `src/containers/app-shell/app-shell.tsx` renders the
  Inadimplência container for the `cheques` tab and keeps the remaining
  placeholders.
- Dependencies: none added. Chart.js 4.4.7 is already pinned by the Início change.
- Unchanged: import pipeline, persistence envelope/migrations, seed, business
  thresholds, pricing, Início, and the remaining screens.
- Privacy: the screen renders only data already held by the provider; no workbook
  bytes or private fixtures are added or bundled.
