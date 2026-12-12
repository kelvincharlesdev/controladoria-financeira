## Context

Change 10 of the migration roadmap, depending on the pure domain (change 2) and
the shell/provider (change 4). The `orcamento` tab still renders `PlaceholderPage`.
The legacy Orçamento x Realizado page is `#page-orcamento`, driven by
`renderBudget()` with `renderBudgetProjection()`, `renderBudgetCurveChart()`,
`renderBudgetCurveGroups()`, `renderBudgetTrendChart()`, `renderBudgetInsights()`,
`renderBudgetActionPlan()`, `renderBudgetTable()`, and the group-metric helper
`budgetGroupMetrics()`. It reads the budget-grupo filter from `budgetDreFilter`
(options from the unique `dre` values in `appData.budgetGroups`) and the period
from `budgetStartMonth` / `budgetEndMonth`, which `initializeStaticFilters()`
populates with `populateMonthSelect(id, 0)` and
`populateMonthSelect(id, closedLast)` over `ACTIVE_MONTHS`.

The pure domain already exposes the budget primitives this page needs:
`buildBudgetSeries`, `effectiveBudgetForGroup`, `groupActualForRange`,
`projectBudget`, `budgetCutoffDate`, `budgetDaysInMonth`, `selectMonthRange`,
`expenseDreOptions`, `expenseCategoryTotals`, and `formatCurrency` /
`formatCurrencyDetailed` / `formatPercent`. What is missing is the page-specific
view logic (budget-group metrics with monthly breakdown and category composition,
the conditional open-month projection model, curve datasets, curve-group risks,
deviation insight models, action-plan priorities), a state selector and hook,
presentational blocks, and two chart configurations. The `dash` series option
needed by the projected curve was already added to `ChartCanvas` in change 9.

Constraints:

- Layer policy: `src/core` stays pure; only `src/core/format` may be imported by
  UI. `src/state` may import `core/domain`; `src/hooks` may import `state`;
  containers/blocks/components may not import `src/core/domain` directly.
- `AppDataProvider` remains the single writer. This screen is read-only and must
  recompute after hydration/import.
- The app is a static export. Charts must not execute Chart.js during SSR or
  `renderToStaticMarkup`; `ChartCanvas` already defers the import to
  `useEffect`.
- Tests are Vitest in a Node environment (no jsdom, no Testing Library); rendered
  output is checked with `renderToStaticMarkup`.
- Chart.js 4.4.7 is already pinned and isolated.

## Goals / Non-Goals

**Goals:**

- Replace the `orcamento` placeholder with the legacy Orçamento x Realizado screen.
- Preserve filter defaults, range slicing, KPI formulas/notes, the conditional
  projection panel and its visibility rule, curve/trend chart styling, projection
  and deviation insight order/text, action-plan guidance and thresholds, table
  drilldown, empty states, and Intl formatting.
- Add only the missing pure derivations; reuse the existing budget domain helpers.
- Keep the layer policy intact by bridging domain results through state and hooks.

**Non-Goals:**

- Changing budget/expense calculations, thresholds, the import parser, or the
  data contract.
- Editing data, adding new filters/insights, redesign, exports, or other screens.
- Recreating the legacy global mutable chart registry or direct DOM manipulation.
- Persisting the page filters (legacy filters are not persisted).

## Decisions

### 1. Map the legacy page one-to-one and keep the legacy labels

The new screen keeps the legacy `#page-orcamento` structure: h1 "Orçamento x
realizado" with its description, the three filters, the four accumulation KPI
cards, the conditional projection panel, the trend panel, the deviation-insight
panel, the "Onde agir primeiro" action plan, and the "Execução orçamentária por
Grupo Omie" table. Every pt-BR label, note, status, empty state, and number format
is copied from `renderBudget()` and its helpers. The exact legacy copy (e.g.
"Orçamento acumulado" vs "Orçamento do mês" when a single month is selected,
"Estouro do último mês" vs "Folga do último mês") is reproduced in the blocks.

Rationale: the roadmap requires legacy parity and the page reuses many strings
that must remain verbatim. Alternatives: introduce a new visual design or change
the KPI set (rejected; not in scope).

### 2. Filter defaults and DRE options come from the budget groups

`src/state/app-data/budget.ts` exports a view selector that resolves the month
options from `activeMonths` (position-bearing, matching `populateMonthSelect`),
defaults `start` to the first active position and `end` to the last active
position, normalizes reversed ranges to ascending, and derives `dreOptions` from
`expenseDreOptions(data.budgetGroups)` (unique budget-group `dre` values sorted
with the default `.sort()`). A `dre` no longer present falls back to `"all"`.
Unlike the Faturamento×Despesas page, the Grupo Omie options MUST come from
`budgetGroups`, not `expenseGroups`, because the legacy `budgetDreFilter` is
populated from `appData.budgetGroups`.

Rationale: parity with `initializeStaticFilters()` and the budget page's own
filter. Alternatives: reuse the expense DRE options (rejected; could show a group
with no budget) or derive options in the block (violates the layer boundary).

### 3. Reuse `buildBudgetSeries`; add group metrics and category composition

The existing `buildBudgetSeries({ budgetGroups, expenseGroups, range })` already
reproduces the legacy KPI inputs (`actualMonthly`, `budgetMonthly`, totals,
deviation, execution, latest actual/budget/deviation). The filtered
`budgetGroups` are passed as the first argument and the full `expenseGroups` as the
second, so `groupActualForRange` matches managerial expense categories by normalized
`dre` and excludes financing cash movements from the actual while the budget keeps
the sheet value exactly.

Add pure helpers to `src/core/domain/budget.ts`:

```ts
export interface BudgetGroupMonth {
  month: MonthName;
  actual: number;
  budget: number;
  deviation: number;
  execution: number; // budget>0 ? actual/budget : (actual>0 ? Infinity : 0)
}

export interface BudgetCategoryContribution {
  category: string;
  total: number;
  latest: number;
  previous: number;
}

export interface BudgetGroupMetrics {
  dre: string;
  category: string;
  budget: number;
  actual: number;
  deviation: number;
  execution: number;
  monthsOver: number;
  monthly: BudgetGroupMonth[];
  categories: BudgetCategoryContribution[];
}

export function buildBudgetGroupMetrics(
  groups: readonly BudgetGroup[],
  expenseGroups: readonly (DreMonthlyGroup & { category: string })[],
  range: MonthRange,
): BudgetGroupMetrics[];

export interface BudgetCurveGroup {
  name: string;
  actual: number;
  budget: number;
  projected: number;
  expectedToDate: number;
  gap: number;
  projectedGap: number;
  level: "critical" | "warning";
}

export function buildBudgetCurveGroups(params: {
  groups: readonly BudgetGroup[];
  expenseGroups: readonly (DreMonthlyGroup & { category: string })[];
  monthIndex: number;
  elapsedDays: number;
  daysInMonth: number;
  maxRisks?: number;
}): BudgetCurveGroup[];
```

`buildBudgetGroupMetrics` ports `budgetGroupMetrics()`: the per-month
actual/budget/deviation/execution, `monthsOver`, and the positive-only category
composition (using the expense groups that normalize to the group name), sorted by
total. `buildBudgetCurveGroups` ports `renderBudgetCurveGroups()`: project each
group by its observed pace, compute the expected-to-date and projected gap, filter
to groups with budget or actual, sort by `projectedGap` descending, and take the
top risks with the legacy `critical` threshold `projectedGap / budget > 0.15`.

Rationale: these are domain calculations and must be unit-testable without React.
Alternatives: compute in the container (untestable under the Node setup, duplicates
rules) or inline in JSX (untestable).

### 4. Conditional open-month projection with a deterministic cutoff

Add `buildBudgetProjection` to `src/core/domain/budget.ts`:

```ts
export interface BudgetProjectionView {
  visible: boolean;
  month: MonthName | null;
  monthIndex: number | null;
  cutoffLabel: string | null;
  elapsedDays: number;
  daysInMonth: number;
  remainingDays: number;
  actual: number;
  budget: number;
  projection: BudgetProjection | null;
  historicalExpenseAverage: number | null;
  closedMonthCount: number;
  projectionBasis: string;
  elapsedShare: number;
  curveGap: number;
  remainingBudget: number;
  daily: {
    labels: string[];
    expected: (number | null)[];
    actual: (number | null)[];
    projected: (number | null)[];
  } | null;
  insight: BudgetProjectionInsight | null;
  groups: BudgetCurveGroup[];
  emptyGroups: boolean;
}
export function buildBudgetProjection(params: {
  budgetGroups: readonly BudgetGroup[];
  expenseGroups: readonly (DreMonthlyGroup & { category: string })[];
  range: MonthRange;
  activeMonthCount: number;
  asOf: string; // ISO date from dataQuality.baseCutoffDate
}): BudgetProjectionView;
```

It ports `renderBudgetProjection()`: the panel is `visible` only when the range is a
single month whose calendar month equals the cutoff month derived from `asOf`
(falling back to the last active month) and the month budget is greater than
zero; otherwise `visible` is false and the container renders nothing. When visible
it reuses `projectBudget` for the numbers, computes the closed-month average from
months before the cutoff calendar index, builds the three daily curves exactly as
`renderBudgetCurveChart()` (expected linear, actual until the cutoff, dashed
projected trend with the cutoff point pinned to actual), and produces the
projection insight level/title/text plus the curve-group risks.

The intentional divergence from legacy is deterministic: legacy calls `new Date()`;
the app derives the "current" month from `dataQuality.baseCutoffDate`, matching
change 9's equilibrium decision and avoiding clock flakiness in unit tests. The
projection text still reads "até {cutoffLabel}" from the resolved cut-date day, not
from the wall clock.

Rationale: the projection is the most calculation-heavy part of the page and must
be deterministic for tests and the fixed year 2026. Alternatives: keep
`new Date()` (non-deterministic; forbidden by the unit-only golden rule) or drop
the panel (drops legacy behavior).

### 5. Deviation insights and action plan as pure models

Add `buildBudgetInsights` and `buildBudgetActionPlan` (or equivalent model
builders) to `src/core/domain/budget.ts`, consuming `BudgetGroupMetrics[]`,
`range`, and the monthly series:

- `budgetDeviationInsights`: the accumulated-execution insight (threshold
  `deviation / totalBudget`: `> 0.08` critical, `> 0` warning, else good), the
  "Maior pressão" insight for the worst overrun (critical when `execution > 1.25`),
  the latest-month override insight when the last month is over, and the
  "Financeiro em base comparável" insight when a group name normalizes to include
  `financeiras`. Order is preserved exactly.
- `budgetActionPriorities`: the top four over-budget groups by deviation, with the
  recurring flag (`monthsOver >= ceil(months/2)`), execution level (`> 1.25`
  critical else warning), the "Abra {grupo} e revise primeiro {top 3 categorias}"
  guidance, and the vendas/financeiras/administrativas category-specific suffixes,
  plus the "No último mês..." note when the latest month is within budget.

The blocks format the exact pt-BR sentences from these models (the Home/
Inadimplência/Faturamento×Despesas pattern), so copy stays in the view layer and
the thresholds stay in the domain.

Rationale: keeps thresholds testable and strings reviewable in one place.
Alternatives: compute inline in blocks (untestable) or format in the domain
(mixes presentation with rules).

### 6. Chart models through `ChartCanvas`

Add `budgetTrendChart(months, actual, budget)` and
`budgetCurveChart(daily)` beside their chart blocks. The trend chart uses two bar
series with the legacy colors (`COLORS.paleBlue` budget fill with `COLORS.blue`
border, `COLORS.teal` actual) and compact value ticks. The curve chart uses three
line series (`COLORS.blue` expected, `COLORS.teal` actual with a thicker border,
`COLORS.red` projected with `dash: [7, 5]`). Because `ChartCanvas` derives
`pointRadius`/`tension` centrally, its fixed `tension: 0.3` is accepted as a small
visual difference; if exact legacy `tension` is required, it can be added as an
optional series prop in this change only if the trend/Início specs stay green.

Rationale: reuse the single static-safe chart component. Alternatives: a second
chart component (duplicates the lazy import/cleanup) or inline Chart.js (forbidden
by the static-export constraint).

### 7. State selector and hook reproduce the legacy filter flow

`src/state/app-data/budget.ts` exports `BudgetView` and
`buildBudgetView(data, activeMonths, filters)`:

```ts
export interface BudgetView {
  start: number;
  end: number;
  months: MonthName[];
  monthOptions: { index: number; month: MonthName }[];
  dreOptions: string[];
  dre: string;
  series: BudgetSeries;
  kpis: BudgetKpiModel[];
  projection: BudgetProjectionView;
  trend: { months: string[]; actual: number[]; budget: number[] };
  groups: BudgetGroupMetrics[];
  insights: BudgetInsightModel[];
  priorities: BudgetPriorityModel[];
  table: BudgetTableRow[];
}

export function buildBudgetView(
  data: Pick<AppData, "expenseGroups" | "budgetGroups" | "dataQuality">,
  activeMonths: readonly MonthName[],
  filters: { start: number | null; end: number | null; dre: string },
): BudgetView;
```

`src/hooks/budget.ts` exports `useBudgetView(filters)` reading `useAppData()` and
`useActiveMonths()`.

Rationale: this is the sanctioned state→hook path; the container passes filters and
receives a fully-derived view, and the blocks never import core/domain.
Alternatives: derive in the container (boundary violation) or in the hook (hooks
may not import core/domain).

### 8. Container owns filter state; blocks stay presentational

Add `src/containers/budget-page/budget-page.tsx` (`"use client"`) owning `start`,
`end` as `number | null` (null = first/last active month) and `dre` (default
`"all"`), passing them to the hook, and rendering:

- `BudgetFilters` — "Período inicial"/"Período final" over `monthOptions` and the
  "Grupo Omie" select over `dreOptions` including "Todos os grupos".
- `BudgetKpis` — the four accumulation cards with legacy labels/notes/colors.
- `BudgetProjection` — panel heading/subtitle, four projection KPIs, curve
  `ChartCanvas`, projection insight, and curve-group risk cards (or the
  "Nenhum grupo projeta estouro" insight).
- `BudgetTrend` — the monthly budget-vs-actual bar chart with title/subtitle.
- `BudgetInsights` — the deviation insight cards.
- `BudgetActionPlan` — the prioritized action cards (or the no-overrun insight).
- `BudgetTable` — the group/category drilldown table with a client-side expand
  toggle (ephemeral UI state only).

Blocks define their own structural prop interfaces (as other pages do) and receive
view slices from the container.

Rationale: page-level filter and drilldown state is ephemeral view state and
belongs in the container/blocks; the data view stays statically testable.
Alternatives: persist filters in the provider (legacy filters are not persisted)
or put filter state in a block (harder to compose).

### 9. Formatting and empty states use existing helpers

KPI and insight amounts use `formatCurrency` (zero decimals); the table uses
`formatCurrencyDetailed` (two decimals); rates use `formatPercent` (one decimal).
Reuse the `value || 0`/safe-division semantics from `core/format`. Empty states:
the projection panel is hidden when not the current open month or when the budget is
zero; curve groups show "Nenhum grupo projeta estouro" when no group projects an
overrun; the action plan shows "Nenhum Grupo Omie acima do orçamento no período"
when nothing is over; an empty filtered table renders the legacy empty row. No
fabricated figures.

Rationale: exact Intl parity and no new formatting API. Alternatives: a dedicated
formatter (redundant with `core/format`).

### 10. Testing strategy

- Domain: specs for `buildBudgetGroupMetrics` (monthly breakdown, months-over,
  category composition, finite/Infinity execution), `buildBudgetCurveGroups`
  (projection, sort, top-4, critical threshold, empty), `buildBudgetProjection`
  (visibility rules, observed pace, historical fallback, no-history, budget zero,
  curve daily values and cutoff pin, insight branches, December edge), and the
  insight/action-plan models over the seed and a synthetic dataset.
- State: `buildBudgetView` spec over the seed and a richer synthetic dataset
  asserting options/defaults, DRE filtering from budget groups, KPI labels for
  single vs multiple months, projection wiring, trend series, insights order, and
  priorities.
- Presentational: `renderToStaticMarkup` specs for filters, KPI values/notes,
  projection KPIs/insight/risk cards/empty, trend panel, deviation insights,
  action plan (with and without overruns), and the table group/detail rows.
- Chart models: assert labels, series values/colors, dashed flag, and accessible
  labels for the two builders; confirm existing chart model specs are unchanged.
- Container/shell: a `BudgetPage` render inside `AppProvider` asserting the legacy
  sections and seed KPI values; an `AppShell` spec confirming the `orcamento` tab
  renders the screen while another tab still shows its page/placeholder.
- Manual: side-by-side visual parity for both charts, the conditional projection,
  status pills, drilldown, single-month selection, and import refresh.

Rationale: matches the existing tooling and the roadmap's unit-only golden rule.
Alternatives: add jsdom/Testing Library (explicitly out of scope).

## Risks / Trade-offs

- [Insight/action-plan copy drifts from the legacy strings] → Keep formatting in
  blocks and assert exact seed sentences in static-render specs; compare manually.
- [Projection determinism vs legacy `new Date()`] → Derive the current month from
  `baseCutoffDate` as the effective date and document the intentional divergence;
  test the visible/hidden branches explicitly.
- [Budget-group DRE options diverge from expense groups] → Derive from
  `budgetGroups` and pin it with a state spec; fall back a missing selection to
  `all`.
- [Actual vs budget mismatch when budget groups contain non-managerial names] →
  Reuse `groupActualForRange` so financing cash movements stay excluded from the
  actual while the budget is preserved; test with a financing category.
- [Chart tension difference vs legacy] → Accept `ChartCanvas`'s fixed tension or
  add an optional series prop only if the existing chart specs stay green.
- [Reversed month selection desync] → normalize the range ascending for analysis
  while binding selects to the raw state, matching the revenue-expenses fix.
- [Large drilldown table overflows] → Keep the legacy column set and responsive
  table wrappers; verify narrow widths manually.

## Migration Plan

1. Add the pure budget page helpers and specs.
2. Add the chart models beside the blocks and their specs.
3. Add the state selector and hook with specs.
4. Add the filters, KPI, projection, trend, insights, action-plan, and table blocks
   with static-render specs.
5. Add the `BudgetPage` container; wire the `orcamento` tab in `AppShell`.
6. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then `/opsx-review`.
7. Rollback: remove the `AppShell` `orcamento` branch and the new page files; the
   domain/state/chart additions are additive and no persisted shape changes.

## Open Questions

- None blocking. Exact Tailwind spacing/chart heights can be tuned during
  implementation without changing spec-level behavior.
