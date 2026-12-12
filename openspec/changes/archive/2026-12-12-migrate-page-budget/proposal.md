## Why

The shell, the pure domain, and the Início, Inadimplência, Faturamento×Despesas,
and Precificação screens have landed, but the Orçamento×Realizado (`orcamento`)
tab still renders the generic placeholder. This screen is the roadmap's budget
execution view: it turns the imported budget and actual expense data into
accumulated execution, deviation analysis, a linear projection of the open month,
an action plan, and a drilldown table. The migration cannot be considered complete
while this mandatory screen is missing.

## What Changes

- Add the Orçamento×Realizado screen for the `orcamento` tab, replacing its
  placeholder with the legacy "Orçamento x realizado" page: page heading and
  description, period and Grupo Omie filters, four accumulation KPI cards, the
  conditional "Projeção linear do mês em andamento" panel (subtitle, four
  projection KPIs, curve chart, projection insight, per-group curve risks), the
  "Orçamento e realizado por mês" chart, the "Análise dos desvios" insight panel,
  the "Onde agir primeiro" action plan, and the "Execução orçamentária por Grupo
  Omie" drilldown table.
- Own the page filters in a client container: "Período inicial"/"Período final"
  over the active months defaulting to the first and last active months (reversed
  selections normalized to an ascending range), and a "Grupo Omie" select whose
  options are derived from the unique `dre` values in the *budget* groups sorted
  ascending, defaulting to all groups.
- Reuse the existing pure budget/expense helpers (`buildBudgetSeries`,
  `effectiveBudgetForGroup`, `groupActualForRange`, `projectBudget`,
  `budgetCutoffDate`, `budgetDaysInMonth`, `selectMonthRange`, and
  `formatCurrency`/`formatCurrencyDetailed`/`formatPercent`) and add only the
  missing page derivations: group metrics with monthly breakdown and category
  composition, the conditional-projection visibility rule, curve datasets, curve
  group risks, deviation insight models, and action-plan priorities.
- Render two charts through the existing client-only `ChartCanvas`: the monthly
  budget vs actual bar chart, and the open-month cumulative curve
  (expected budget, actual-to-cutoff, and dashed projected trend). Reuse the
  additive `dash` series option added in change 9.
- Preserve legacy pt-BR labels, KPI notes, projection visibility, threshold
  colors/status pills, insight sentences and order, action-plan guidance,
  drilldown rows, empty states, and Intl formatting: `formatCurrency` (0
  decimals) for KPIs/insights, `formatCurrencyDetailed` (2) for the table,
  `formatPercent` (1).
- **Non-goals**: no data editing, new budget/expense calculations or thresholds,
  redesign, exports, changes to the import/parsing pipeline, persistence, seed, or
  the other six screens. Do not reintroduce the legacy global mutable chart state
  or DOM manipulation.

## Capabilities

### New Capabilities

- `budget-page`: the Orçamento×Realizado screen — active-month and budget-Grupo
  Omie filters, accumulated execution KPIs, the conditional open-month linear
  projection with curve chart and per-group risks, the monthly budget-vs-actual
  chart, deviation insights, the action plan, the group drilldown table, empty
  states, and readings derived from the imported provider data.

### Modified Capabilities

<!-- None. Existing app-shell tab targets, domain, persistence, and chart behavior
are consumed unchanged. -->

## Impact

- New code: `src/containers/budget-page/` (screen container and filter state),
  `src/blocks/` for filters, KPIs, projection, trend chart, deviation insights,
  action plan, and execution table, `src/state/app-data/budget.ts` with a spec,
  `src/hooks/budget.ts`, chart models beside the chart blocks, and page-specific
  pure helpers added to `src/core/domain/budget.ts` plus specs.
- Modified: `src/containers/app-shell/app-shell.tsx` renders the new container for
  the `orcamento` tab while keeping the remaining placeholders; `src/hooks/index.ts`
  exports the new hook.
- Dependencies: none added. Chart.js 4.4.7 is already pinned.
- Unchanged: import pipeline, persistence envelope/migrations, seed, business
  thresholds, pricing, Início, Inadimplência, Faturamento×Despesas, and the
  remaining screens.
- Privacy: the screen renders only data already held by the provider; no workbook
  bytes or private fixtures are added or bundled.
