## 1. Pure domain helpers

- [x] 1.1 Add `expenseDreOptions(groups)` to `src/core/domain/expenses.ts` returning the unique `dre` values sorted with the legacy default `.sort()`.
- [x] 1.2 Add `movingAverage(values, windowSize = 3)` and `linearTrend(values)` to `src/core/domain/expenses.ts` reproducing the legacy first/second-half averages and safe division.
- [x] 1.3 Add `expenseCategoryTotals(groups, range)` and `expenseVolatility(groups, range)` returning ranked category totals and the highest `(max − mean) / mean` category.
- [x] 1.4 Add `buildRevenueChannelRows(revenue, range)` to `src/core/domain/revenue.ts` adding each channel's revenue share over the summed channel revenue.
- [x] 1.5 Add `revenueCompareHighlights(params)` to `src/core/domain/revenue.ts` projecting the latest/previous comparable row, top category and concentration, expense evolution, and efficiency delta in percentage points.
- [x] 1.6 Add `RevenueCompareInsight` and `revenueCompareInsights(params)` returning the five legacy insight models in order (accumulated, latest, lowest, target gap, pending months).
- [x] 1.7 Add `revenueComparePill(params)` returning the legacy pill level/kind/month for the awaiting-revenue, partial, accumulated-vs-latest, low-efficiency, positive, and unavailable branches.
- [x] 1.8 Add `RevenueEquilibrium` types and `buildRevenueEquilibrium({ revenue, expenseGroups, budgetGroups, asOf })` porting `renderEquilibriumPath()`: day cutoff, 40/60 historical base, observed pace/forecast, projected result/deficit, future required revenue distribution, daily curves, target reading, and future summary; derive the current month from `asOf`.
- [x] 1.9 Export the new helpers from `src/core/domain/index.ts` where needed and add `expenses.spec.ts`/`revenue.spec.ts` cases covering DRE options, moving average, linear trend, category totals/volatility, channel shares, highlights, all insight branches, all pill branches, and equilibrium with/without history, partial month, deficit distribution, December edge, and missing revenue.

## 2. Chart canvas extension

- [x] 2.1 Add optional `dash?: readonly number[]` to `ChartSeries` and apply `borderDash` to line datasets in `src/components/chart-canvas/chart-canvas.tsx` without changing existing bar/line/axis/legend behavior.
- [x] 2.2 Add `revenueExpenseComparisonChart(rows)`, `expenseTrendChart(labels, actual, moving)`, and `revenueEquilibriumChart(daily)` builders beside the chart blocks using the legacy colors (`#2878bd` bars, `#0f8f9d` teal, `#3559a8` indigo, `#ff1744` red, `#25a6c4` cyan), full month labels, compact value ticks, a percent rate axis for the comparison, and dashed `[7,5]`/`[3,5]` lines for the equilibrium chart.
- [x] 2.3 Add chart model specs asserting labels, series values/colors, axes, the efficiency `×100` conversion, null returned values, dashed flags, and accessible labels; confirm existing Início/Inadimplência chart model specs are unchanged.

## 3. State selector and hook

- [x] 3.1 Add `src/state/app-data/revenue-expenses.ts` with `RevenueExpensesView` and `buildRevenueExpensesView(data, activeMonths, filters)` composing the domain helpers, resolving auto first/last month defaults, falling back a missing DRE to `all`, and slicing the range with `selectMonthRange`.
- [x] 3.2 Populate the view with month/DRE options, comparison rows and totals, highlight cards, pill text, comparison insights, the executive KPI block (comparable revenue, full-range expense, result, efficiency, pending months, partial label), channel rows/totals, expense series and moving average, expense diagnostics, and the equilibrium projection.
- [x] 3.3 Add `src/state/app-data/revenue-expenses.spec.ts` covering seed defaults/options/executive KPIs/highlights/pill/insights/channels/expense series and a richer synthetic dataset for DRE filtering, comparable-vs-full-range expenses, partial months, empty states, and reversed ranges.
- [x] 3.4 Add `src/hooks/revenue-expenses.ts` exporting `useRevenueExpensesView(filters)` reading `useAppData()` and `useActiveMonths()`; export it from the hooks barrel.

## 4. Presentational blocks

- [x] 4.1 Add `src/blocks/revenue-expenses-filters/` with "Período inicial"/"Período final" selects over active-month indexes and the "Grupo Omie" select over DRE options including "Todos os grupos".
- [x] 4.2 Add `src/blocks/revenue-expenses-kpis/` with the four executive cards, legacy notes, and accent/status colors.
- [x] 4.3 Add `src/blocks/revenue-compare/` with the panel heading/subtitles/notes, status pill, four highlight cards, comparison `ChartCanvas`, insight cards, and the monthly table with partial labels, two-decimal currency, one-decimal rates, and the empty state.
- [x] 4.4 Add `src/blocks/revenue-channels/` with the target and target-less column sets, channel badges, participation/attainment, and the spanning empty row.
- [x] 4.5 Add `src/blocks/expense-trend/` with the bar plus moving-average chart and legacy panel title/subtitle.
- [x] 4.6 Add `src/blocks/expense-diagnostics/` rendering the four legacy insight cards with exact sentences and levels.
- [x] 4.7 Add `src/blocks/revenue-equilibrium/` with the four summary cards, the future-month break-even cards (or "Sem meses futuros"), the equilibrium `ChartCanvas`, and the three insight cards.
- [x] 4.8 Add `renderToStaticMarkup` specs for filters, executive KPI values/notes, comparison pill/highlights/table/insights/empty state, channel columns with and without targets and the empty row, expense diagnostics, and equilibrium summary/future cards/insights.

## 5. Container and shell wiring

- [x] 5.1 Add `src/containers/revenue-expenses-page/` (`"use client"`) owning auto start/end and the DRE filter, and composing the filters, KPI, comparison, channels, expense trend, diagnostics, and equilibrium blocks.
- [x] 5.2 Add a `RevenueExpensesPage` render spec inside `AppProvider` asserting "Faturamento X Despesas", the filter labels, four executive KPI labels/seed values, the comparison/table/channel sections, the expense diagnostics, the equilibrium section, and the absence of placeholder text.
- [x] 5.3 Update `src/containers/app-shell/app-shell.tsx` to render `RevenueExpensesPage` for the `despesas` tab while keeping `HomePage`, `DelinquencyPage`, `PricingPage`, and the remaining placeholders.
- [x] 5.4 Add/adjust `AppShell` specs to confirm the Faturamento x Despesas tab renders the screen and another unimplemented tab still renders its placeholder.

## 6. Verification

- [x] 6.1 Run `pnpm typecheck` and fix any type errors.
- [x] 6.2 Run `pnpm lint` and resolve any boundary, unused, or jsx-a11y findings.
- [x] 6.3 Run `pnpm test` and confirm all domain, state, block, container, chart, and shell specs pass.
- [x] 6.4 Run `pnpm build` and confirm the static export succeeds.
- [x] 6.5 Perform the manual parity checklist against the legacy page: filter defaults/options, DRE filtering, seed KPIs/highlights/pill, comparison chart/table/insights, channel columns with/without targets, expense trend and diagnostics, equilibrium summary/future cards/chart, partial month, and import refresh.
- [x] 6.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
