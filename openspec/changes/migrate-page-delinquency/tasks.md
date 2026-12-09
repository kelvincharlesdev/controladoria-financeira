## 1. Pure domain helpers

- [x] 1.1 Add `delinquencyAvailableMonths()` and `delinquencyCreditorNames()` to `src/core/domain/delinquency.ts`, deriving months in calendar order from data entries and unique creditor names with the legacy default `.sort()`.
- [x] 1.2 Add `DelinquencyTrend` and `delinquencyTrend(monthly)` using the last two points with `hasData`, `(current − previous) / (previous || 1)`, and the null/warning, >15% critical, >0 warning, and good levels.
- [x] 1.3 Add `DelinquencyInsight`, `DelinquencyInsightKind`, and `delinquencyInsights(monthly, creditors, totalRate)` returning the four legacy models in order (highest month, highest impact, critical concentration up to two, consolidated).
- [x] 1.4 Add `filterDelinquencyCreditors(creditors, risk)` using the shared `delinquencyRisk()` keys/constants for the all/good/warning/critical buckets.
- [x] 1.5 Add `DelinquencyRecurringSummary`, `delinquencyRecurringSummary(records, recurringCreditors)` with count, returned, participation, and unweighted average rate.
- [x] 1.6 Add `DelinquencyCreditorMonth`, `DelinquencyRecurringRow`, and `buildDelinquencyRecurringRows(records, recurringCreditors, range)` with per-month deposited/returned/rate, share, trend, and interpretation bucket.
- [x] 1.7 Export the new helpers from `src/core/domain/index.ts` where needed and add `src/core/domain/delinquency.spec.ts` cases for options, risk filtering, all trend branches, all four insights, recurring summary, and recurring row detail/trend/interpretation.

## 2. State selector and hook

- [x] 2.1 Add `src/state/app-data/delinquency.ts` with `DelinquencyRiskFilter`, `DelinquencyView`, and `buildDelinquencyView(data, activeMonths, filters)` composing the domain helpers, resolving auto first/last month defaults, falling back missing creditors to `all`, and slicing the range with `selectMonthRange`.
- [x] 2.2 Populate the view with current creditor options, records, monthly points, totals, trend, risk-filtered creditors, recurring count/summary/rows, ordered insights, top-seven concentration items with risk keys, and top-twelve ranking rows.
- [x] 2.3 Add `src/state/app-data/delinquency.spec.ts` covering seed defaults/options/totals/trend/ranking and a richer synthetic dataset for risk filtering, creditor filtering, recurring rows, concentration order, empty states, and reversed ranges.
- [x] 2.4 Add `src/hooks/delinquency.ts` exporting `useDelinquencyView(filters)` that reads `useAppData()` and `useActiveMonths()`; export it from the hooks barrel.

## 3. Chart canvas extension

- [x] 3.1 Extend `ChartSeries` with optional `colors` and `maxBarThickness`, and `ChartCanvasProps` with optional `indexAxis` and `showLegend`, including all new props in `configKey`.
- [x] 3.2 Build a horizontal layout when `indexAxis === "y"`: compact value ticks on the x axis, category labels on the y axis without grid, no custom y-axis id, per-point bar colors, and hidden legend by default; keep the existing vertical/dual-axis path unchanged.
- [x] 3.3 Add chart models `delinquencyMonthlyChart(monthly)` and `delinquencyConcentrationChart(items)` beside the chart blocks with the legacy colors (`#2878bd` bars, `#3559a8` line, `#ff1744`/`#ffff8d`/`#16856b` risk bars), full month labels, dual axes, horizontal concentration, and accessible labels.
- [x] 3.4 Add model specs asserting labels, returned/rate arrays (including the legacy rate-null-to-zero coercion and null returned bars), colors, axes, and horizontal/legend flags; confirm existing Início chart model/spec behavior is unchanged.

## 4. Presentational blocks

- [x] 4.1 Add `src/blocks/delinquency-filters/` with "Período inicial"/"Período final" selects over available month indexes, the creditor select with "Todos os credores", and the risk select with "Todas", "Até 3%", "Acima de 3% até 5%", and "Acima de 5%".
- [x] 4.2 Add `src/blocks/delinquency-kpis/` with the four legacy cards, notes, accent/status colors, and a recurring card that renders as a button only when the count is greater than zero and forwards the trigger ref.
- [x] 4.3 Add `src/blocks/delinquency-trend/` with the legacy panel title/subtitle, trend pill wording/styles, and the monthly `ChartCanvas`.
- [x] 4.4 Add `src/blocks/delinquency-insights/` rendering the four insight kinds with the exact legacy sentences and levels, using `formatCurrency`/`formatPercent`.
- [x] 4.5 Add `src/blocks/delinquency-concentration/` with the risk legend ("Ideal ≤ 3%", "Atenção > 3% até 5%", "Crítico > 5%"), legacy subtitle, and horizontal chart.
- [x] 4.6 Add `src/blocks/delinquency-ranking/` with the five columns, two-decimal currency, one-decimal rates, risk pills, rate emphasis, and the spanning empty row.
- [x] 4.7 Add `src/blocks/delinquency-recurring-dialog/` with role/aria, title/subtitle, summary values, recurring list with "Analisar", empty state, initial detail prompt, selected detail stats/month chips/interpretation/trend note, close button, backdrop click, Escape, Tab focus trap, and initial focus.
- [x] 4.8 Add `renderToStaticMarkup` specs for filters, KPI notes/action state, trend pill, insight sentences, concentration legend/chart label, ranking rows/empty state, and the recurring dialog summary/list/initial detail.

## 5. Container and shell wiring

- [x] 5.1 Add `src/containers/delinquency-page/` (`"use client"`) owning auto start/end, creditor, risk, dialog open/selected-creditor state, the recurring KPI trigger ref, and composing the filter, KPI, trend, insights, concentration, ranking, and dialog blocks.
- [x] 5.2 Wire filter changes to recompute the hook view, reset the recurring selection when it leaves the recurring rows, and restore focus to the KPI when the dialog closes.
- [x] 5.3 Add a `DelinquencyPage` render spec inside `AppProvider` asserting "Cheques devolvidos", the filter labels, four KPI labels/seed values, both chart labels, insights, ranking, and the absence of placeholder text.
- [x] 5.4 Update `src/containers/app-shell/app-shell.tsx` to render `DelinquencyPage` for the `cheques` tab while keeping `HomePage`, `PricingPage`, and the remaining placeholders.
- [x] 5.5 Add/adjust `AppShell` specs to confirm the Inadimplência tab renders the screen and the default tab still renders its current placeholder.

## 6. Verification

- [x] 6.1 Run `pnpm typecheck` and fix any type errors.
- [x] 6.2 Run `pnpm lint` and resolve any boundary, unused, or jsx-a11y findings.
- [x] 6.3 Run `pnpm test` and confirm all domain, state, block, container, chart, and shell specs pass.
- [x] 6.4 Run `pnpm build` and confirm the static export succeeds.
- [ ] 6.5 Perform the manual parity checklist against the legacy page: filter defaults/options, risk/creditor filtering, seed KPIs and trend, monthly and concentration charts, insights, ranking, recurring dialog keyboard/Escape/backdrop/focus return, and import refresh.
- [x] 6.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
