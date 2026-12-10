## Why

The shell, provider, pure domain, and the Início, Inadimplência, and Precificação
screens landed in earlier changes, but the Faturamento×Despesas (`despesas`) tab
still renders the generic placeholder. This is the default tab of the app and the
cross-analysis behind Início's revenue×expense chart: it is where the imported
revenue and managerial expense data become accumulated KPIs, a monthly comparison,
channel performance, expense evolution/diagnostics, and a revenue projection. The
roadmap cannot complete while this mandatory screen is missing.

## What Changes

- Add the Faturamento×Despesas screen for the `despesas` tab, replacing its
  placeholder with the legacy "Faturamento X Despesas" page: page heading and
  description, period and Grupo Omie filters, four executive KPI cards, the
  "Faturamento X Despesas" comparison panel (status pill, four highlight cards,
  dual-axis chart, insights, month table), the "Desempenho dos canais" table, the
  "Evolução das despesas" chart, the "Diagnóstico de custos" insights, and the
  "Projeção de faturamento — histórico e realizado" panel.
- Own the page filters in a client container: "Período inicial"/"Período final"
  over the active months defaulting to the first and last active months (reversed
  selections normalized to an ascending range), and a "Grupo Omie" select whose
  options are derived from the unique `dre` values in the expense groups sorted
  ascending, defaulting to all groups.
- Reuse existing pure helpers (`revenueTotal`, `revenueTarget`,
  `revenueHasTargets`, `revenueChannelsForRange`, `buildRevenueExpenseComparison`,
  `aggregateExpenses`, `filterManagerialExpenseGroups`, `selectMonthRange`, and
  `formatCurrency`/`formatCurrencyDetailed`/`formatPercent`) and add only the
  missing page derivations: DRE options, channel share, expense moving average and
  linear trend, executive KPI/insight models, comparison highlight/pill models,
  and the revenue-equilibrium projection model.
- Render three charts through the existing client-only `ChartCanvas`: the monthly
  revenue bars/expense bars plus operational-efficiency line on a dual axis, the
  monthly expense bars with a three-month moving-average line, and the
  day-of-month equilibrium projection with expected/actual/forecast/required lines.
  Extend `ChartCanvas` additively with dashed-line support so the projection lines
  match the legacy styling without changing existing charts.
- Preserve legacy pt-BR labels, KPI notes, partial-month suffix from
  `dataQuality.baseCutoffDate`, status-pill wording, insight sentences and order,
  channel table columns (with and without targets), empty states, and Intl
  formatting: `formatCurrency` (0 decimals) for KPIs/insights, and
  `formatCurrencyDetailed` (2) for the comparison/channel tables and chart
  tooltips, `formatPercent` (1).
- **Non-goals**: no data editing, new revenue/expense/budget calculations or
  thresholds, redesign, exports, changes to the import/parsing pipeline,
  persistence, seed, or the other six screens. Do not add UI that is absent from
  the legacy DOM (the legacy revenue-channel canvas and expense-group ranking table
  exist only as dead code and SHALL NOT be recreated).

## Capabilities

### New Capabilities

- `revenue-expenses-page`: the Faturamento×Despesas screen — active-month and
  DRE filters, accumulated executive KPIs, month-by-month revenue/expense
  comparison with efficiency, revenue channel performance, expense evolution and
  diagnostics, the revenue-equilibrium projection, empty states, and readings
  derived from the imported provider data.

### Modified Capabilities

<!-- None. Existing app-shell tab targets, domain, persistence, and chart behavior
are consumed unchanged; ChartCanvas only gains additive optional props. -->

## Impact

- New code: `src/containers/revenue-expenses-page/` (screen container and filter
  state), `src/blocks/` for filters, KPIs, comparison panel, channel table, expense
  trend, expense diagnostics, and revenue equilibrium, `src/state/app-data/revenue-expenses.ts`
  with a spec, `src/hooks/revenue-expenses.ts`, chart models beside the chart
  blocks, and page-specific pure helpers added to `src/core/domain/revenue.ts`
  and `src/core/domain/expenses.ts` plus specs.
- Modified: `src/components/chart-canvas/` gains an additive optional dashed-line
  prop for line series; `src/containers/app-shell/app-shell.tsx` renders the new
  container for the `despesas` tab while keeping the remaining placeholders.
- Dependencies: none added. Chart.js 4.4.7 is already pinned.
- Unchanged: import pipeline, persistence envelope/migrations, seed, business
  thresholds, pricing, Início, Inadimplência, and the remaining screens.
- Privacy: the screen renders only data already held by the provider; no workbook
  bytes or private fixtures are added or bundled.
