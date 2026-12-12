## 1. Pure domain helpers

- [x] 1.1 Add `BudgetGroupMonth`, `BudgetCategoryContribution`, `BudgetGroupMetrics`, and `buildBudgetGroupMetrics(groups, expenseGroups, range)` to `src/core/domain/budget.ts` porting `budgetGroupMetrics()` (monthly actual/budget/deviation/execution, `monthsOver`, positive-only category composition sorted by total).
- [x] 1.2 Add `BudgetCurveGroup` and `buildBudgetCurveGroups({ groups, expenseGroups, monthIndex, elapsedDays, daysInMonth, maxRisks })` porting `renderBudgetCurveGroups()` (observed-pace projection, expected-to-date, projected gap, budget/actual filter, sort, top risks, `>15%` critical threshold).
- [x] 1.3 Add `BudgetProjectionInsight`, `BudgetProjectionView`, and `buildBudgetProjection({ budgetGroups, expenseGroups, range, activeMonthCount, asOf })` porting `renderBudgetProjection()`: single-month/current-open-month/budget>0 visibility, `projectBudget` reuse, closed-month average, projection basis text, three daily curves with the cutoff pin, insight branches, and curve groups.
- [x] 1.4 Add `BudgetDeviationInsight`/`budgetDeviationInsights(...)` and `BudgetPriority`/`budgetActionPriorities(...)` models porting `renderBudgetInsights()` and `renderBudgetActionPlan()` (thresholds, order, recurrence flag, top-category guidance, group-specific suffixes).
- [x] 1.5 Add `budget.spec.ts` cases for group metrics (monthly, months-over, category composition, Infinity execution), curve groups (sort, top-4, empty, critical threshold), projection (visibility branches, observed pace, historical fallback, no history, budget zero, daily curves/cutoff pin, December) and the insight/action models over the seed and a synthetic dataset.

## 2. Chart models

- [x] 2.1 Add `budgetTrendChart(months, actual, budget)` beside the trend block using the legacy colors (`rgba(40, 120, 189, 0.12)` budget fill with `#2878bd` border, `#0f8f9d` actual), compact value ticks, and an accessible label.
- [x] 2.2 Add `budgetCurveChart(daily)` beside the projection block using `#2878bd` expected, `#0f8f9d` actual (thicker), and `#ff1744` projected with `dash: [7, 5]`, plus an accessible label.
- [x] 2.3 Add chart-model specs asserting labels, series values/colors, the dashed flag, null projected slots, and accessible labels; confirm existing chart model specs are unchanged.

## 3. State selector and hook

- [x] 3.1 Add `src/state/app-data/budget.ts` with `BudgetView` and `buildBudgetView(data, activeMonths, filters)` resolving auto first/last active-month defaults, normalizing reversed ranges ascending, deriving Grupo Omie options from `expenseDreOptions(data.budgetGroups)`, and falling back a missing selection to `all`.
- [x] 3.2 Populate the view with the accumulation KPI models (single vs multiple month labels), `buildBudgetSeries`, projection, trend series, group metrics, deviation insights, action priorities, and table rows.
- [x] 3.3 Add `src/state/app-data/budget.spec.ts` covering seed defaults/options/KPIs/projection/insights/priorities plus a richer synthetic dataset for Grupo Omie filtering, financing-category exclusion, single-month KPIs, reversed ranges, and missing-selection fallback.
- [x] 3.4 Add `src/hooks/budget.ts` exporting `useBudgetView(filters)` reading `useAppData()` and `useActiveMonths()`; export it from the hooks barrel.

## 4. Presentational blocks

- [x] 4.1 Add `src/blocks/budget-filters/` with "Período inicial"/"Período final" selects over active-month positions and the "Grupo Omie" select including "Todos os grupos".
- [x] 4.2 Add `src/blocks/budget-kpis/` with the four accumulation cards, legacy labels/notes, and accent colors.
- [x] 4.3 Add `src/blocks/budget-projection/` rendering the panel subtitle, four projection KPIs, curve chart, projection insight, and curve-group risk cards (or "Nenhum grupo projeta estouro"); render nothing when the projection is not visible.
- [x] 4.4 Add `src/blocks/budget-trend/` with the monthly budget-vs-actual bar chart and the legacy panel title/subtitle.
- [x] 4.5 Add `src/blocks/budget-insights/` rendering the deviation insight cards in legacy order and levels.
- [x] 4.6 Add `src/blocks/budget-action-plan/` rendering the prioritized action cards or the no-overrun insight.
- [x] 4.7 Add `src/blocks/budget-table/` with the group/category drilldown table, situation pills, expand toggle, and empty row.
- [x] 4.8 Add `renderToStaticMarkup` specs for filters, KPI values/notes, projection KPIs/insight/risks/empty visibility, trend panel, insights, action plan with and without overruns, and the table group/detail rows.

## 5. Container and shell wiring

- [x] 5.1 Add `src/containers/budget-page/` (`"use client"`) owning auto start/end and the Grupo Omie filter, and composing the filters, KPI, projection, trend, insights, action-plan, and table blocks.
- [x] 5.2 Add a `BudgetPage` render spec inside `AppProvider` asserting "Orçamento x realizado", the filter labels, four KPI labels/seed values, the trend/insight/action-plan/table sections, and the absence of placeholder text.
- [x] 5.3 Update `src/containers/app-shell/app-shell.tsx` to render `BudgetPage` for the `orcamento` tab while keeping the remaining placeholders.
- [x] 5.4 Add/adjust `AppShell` specs to confirm the Orçamento x Realizado tab renders the screen and another unimplemented tab still renders its placeholder.

## 6. Verification

- [x] 6.1 Run `pnpm typecheck` and fix any type errors.
- [x] 6.2 Run `pnpm lint` and resolve any boundary, unused, or jsx-a11y findings.
- [x] 6.3 Run `pnpm test` and confirm all domain, state, block, container, chart, and shell specs pass.
- [x] 6.4 Run `pnpm build` and confirm the static export succeeds.
- [x] 6.5 Perform the manual parity checklist against the legacy page: filter defaults/options, Grupo Omie filtering, seed KPIs, conditional projection (visible/hidden), curve/trend charts, deviation insights, action plan, drilldown, single-month selection, and import refresh.
- [x] 6.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
