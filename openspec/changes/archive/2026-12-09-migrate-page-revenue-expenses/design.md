## Context

Change 9 of the migration roadmap, depending on the pure domain (change 2) and the
shell/provider (change 4). The `despesas` tab is the app's default tab and still
renders `PlaceholderPage`. The legacy Faturamento x Despesas page is `#page-despesas`
("Faturamento X Despesas"), driven by `renderExpenses()` with
`renderExpenseRevenueComparison()`, `renderRevenueChannels()`,
`renderExpenseTrendChart()`, `renderExpenseInsights()`, `renderEquilibriumPath()`,
and the shared filter helpers `populateMonthSelect()` / `fillDreSelect()` /
`monthRange()`.

The pure domain and state already expose the primitives this page needs:
`revenueTotal`, `revenueTarget`, `revenueHasTargets`, `revenueChannelsForRange`,
`buildRevenueExpenseComparison`, `aggregateExpenses`,
`filterManagerialExpenseGroups`, `selectMonthRange`, and the `formatCurrency` /
`formatCurrencyDetailed` / `formatPercent` helpers. What is missing is the
page-specific view logic (DRE options, channel shares, moving average/trend,
executive KPI and insight models, comparison highlight/pill models, the
equilibrium projection), a state selector and hook, presentational blocks, three
chart configurations, and one additive `ChartCanvas` prop (dashed lines).

Constraints:

- Layer policy: `src/core` stays pure; only `src/core/format` may be imported by
  UI. `src/state` may import `core/domain`; `src/hooks` may import `state`;
  containers/blocks/components may not import `src/core/domain` directly.
- `AppDataProvider` remains the single writer. This screen is read-only and must
  recompute after hydration/import.
- The app is a static export. Charts must not execute Chart.js during SSR or
  `renderToStaticMarkup`; `ChartCanvas` already handles this with a lazy import
  inside `useEffect`.
- Tests are Vitest in a Node environment (no jsdom, no Testing Library); rendered
  output is checked with `renderToStaticMarkup`.
- Chart.js 4.4.7 is already pinned and isolated.

## Goals / Non-Goals

**Goals:**

- Replace the `despesas` placeholder with the legacy Faturamento x Despesas screen.
- Preserve filter defaults, range slicing, KPI formulas/notes, partial-month
  suffix, highlight/pill wording, insight order/text, channel columns, expense
  diagnostics, equilibrium projection, empty states, and Intl formatting.
- Add only the missing pure derivations; reuse the existing domain helpers.
- Extend `ChartCanvas` additively (dashed lines) so the equilibrium chart matches
  the legacy styling while existing charts stay intact.
- Keep the layer policy intact by bridging domain results through state and hooks.

**Non-Goals:**

- Changing revenue/expense/budget calculations, thresholds, the import parser, or
  the data contract.
- Editing data, adding new filters/insights, redesign, exports, or other screens.
- Recreating elements absent from the legacy DOM (the dead `revenueChannelChart`
  canvas and `expenseGroupTable` ranking).
- Adding jsdom, Testing Library, Playwright, or axe.

## Decisions

### 1. Map the legacy page one-to-one and keep the legacy labels

The new screen keeps the legacy `#page-despesas` structure: h1 "Faturamento X
Despesas" with its description, the three filters, the four executive KPI cards,
the "Faturamento X Despesas" comparison panel (subtitle, notes, pill, four
highlight cards, chart, insights, table), the "Desempenho dos canais" table, the
"Evolução das despesas" chart, the "Diagnóstico de custos" insights, and the
"Projeção de faturamento — histórico e realizado" panel. Every pt-BR label, note,
status, empty state, and number format is copied from `renderExpenses()` and its
helpers. The legacy DOM has no revenue-channel canvas and no `expenseGroupTable`,
so the new page omits both (their render functions early-return in legacy).

Rationale: the roadmap requires legacy parity, and the page reuses many strings
that must remain verbatim. Alternatives: introduce a new visual design or add the
dead charts (rejected; not in scope and not visible in legacy).

### 2. Extend `src/core/domain/expenses.ts` and `revenue.ts` with page helpers

Reuse the existing aggregations and add only the missing pure derivations:

```ts
// expenses.ts
export function expenseDreOptions(groups: readonly { dre: string }[]): string[];
export function movingAverage(values: readonly number[], windowSize?: number): number[];
export function linearTrend(values: readonly number[]): number;
export interface ExpenseDiagnosticInput {
  groups: readonly (DreMonthlyGroup & { category: string })[];
  monthly: readonly number[];
  range: MonthRange;
}
export function expenseCategoryTotals(
  groups: readonly (DreMonthlyGroup & { category: string })[],
  range: MonthRange,
): CategoryTotal[];
export function expenseVolatility(groups, range): { category: string; ratio: number } | null;
```

```ts
// revenue.ts
export interface RevenueChannelRow extends RevenueChannelPeriod { share: number }
export function buildRevenueChannelRows(revenue, range): RevenueChannelRow[];

export interface RevenueCompareHighlights {
  latestResult: number | null;
  latestComparableMonth: MonthName | null;
  topCategory: CategoryTotal | null;
  categoryConcentration: number | null;
  expenseEvolution: number | null;
  expenseEvolutionMonth: MonthName | null;
  expenseEvolutionPreviousMonth: MonthName | null;
  latestEfficiency: number | null;
  previousEfficiency: number | null;
  efficiencyDeltaPp: number | null;
}
export function revenueCompareHighlights(params): RevenueCompareHighlights;

export interface RevenueCompareInsight {
  kind: "accumulated" | "latest" | "lowest" | "target" | "pending";
  level: "good" | "warning" | "critical";
  month?: MonthName;
  lowestMonth?: MonthName;
  amount?: number;
  gaps?: number;
  pendingMonths?: MonthName[];
  accumulatedEfficiency: number;
}
export function revenueCompareInsights(params): RevenueCompareInsight[];

export type RevenueComparePillLevel = "good" | "warning" | "critical";
export function revenueComparePill(params): { level: RevenueComparePillLevel; kind: ...; month?: MonthName };
```

The comparison row math already lives in `buildRevenueExpenseComparison`; the new
helpers only project the highlight cards, insight models, and pill state from that
comparison plus the top category totals. The blocks, not the domain, format the
exact pt-BR sentences (matching the Home/Inadimplência pattern). `movingAverage`
and `linearTrend` reproduce the legacy helpers exactly. `expenseDreOptions`
mirrors `fillDreSelect()`: unique `dre` values sorted with the default `.sort()`; the
state feeds it the managerial groups so financing-only groups do not appear as an
empty filter option.

Rationale: these are domain calculations and must be unit-testable without React.
Alternatives: compute in the container (untestable under the Node setup, duplicates
rules) or inline in JSX (untestable).

### 3. Add a dedicated equilibrium projection helper

Add a pure `buildRevenueEquilibrium` to `src/core/domain/revenue.ts`:

```ts
export interface RevenueEquilibriumMonth {
  month: MonthName;
  index: number;
  revenue: number;
  expense: number;
  target: number | null;
  budget: number;
}

export interface RevenueEquilibriumFuture {
  month: MonthName;
  index: number;
  forecast: number | null;
  required: number | null;
  target: number | null;
  budget: number;
}

export interface RevenueEquilibrium {
  currentMonth: MonthName;
  currentIndex: number;
  daysInMonth: number;
  elapsedDays: number;
  remainingDays: number;
  realized: number;
  forecast: number | null;
  target: number | null;
  budget: number;
  budgetGap: number | null;
  accumulatedActual: number;
  projectedResult: number | null;
  projectedDeficit: number;
  requiredRevenue: number;
  historicalLabel: string;
  future: RevenueEquilibriumFuture[];
  daily: {
    labels: string[];
    budget: (number | null)[];
    actual: (number | null)[];
    forecast: (number | null)[];
    required: (number | null)[];
  };
  targetReading: string;
  futureSummary: string;
}
export function buildRevenueEquilibrium(params: {
  revenue: Revenue | null | undefined;
  expenseGroups: readonly ExpenseGroup[];
  budgetGroups: readonly BudgetGroup[];
  asOf: string; // ISO date from dataQuality.baseCutoffDate
}): RevenueEquilibrium;
```

The helper ports `renderEquilibriumPath()` verbatim: the day cutoff and elapsed /
remaining days, the 40%/60% historical base, the observed pace and blended
forecast (`max(realized, observedWeight*runRate + (1-observedWeight)*base)`, base
alone without revenue, run rate without history), the accumulated and projected
results, the deficit distribution across later months, the future cards, the four
daily curves, and the three insight texts. The difference versus legacy is the
deterministic "current month": legacy calls `new Date()`, but the app fixes year
2026 and the analysis state is the imported base, so the current month SHALL be
derived from `dataQuality.baseCutoffDate` (falling back to the last month with
revenue or expense, then December). The projection always consumes the full
managerial expense set (not the selected Grupo Omie), matching
`renderEquilibriumPath()`; the DRE filter scopes the comparison, trend, and
diagnostics only.

Rationale: the projection is the most calculation-heavy part of the page and must
be deterministic for tests; deriving the month from the imported cutoff matches the
legacy at import time and avoids clock flakiness. Alternatives: keep `new Date()`
(non-deterministic; forbidden by the unit-only golden rule) or drop the section
(drops legacy behavior).

### 4. Add a state selector and a hook that reproduce the legacy filter flow

`src/state/app-data/revenue-expenses.ts` exports:

```ts
export type RevenueExpensesDreFilter = string; // "all" or an exact dre value

export interface RevenueExpensesView {
  start: number;
  end: number;
  months: MonthName[];
  monthOptions: { index: number; month: MonthName }[];
  dreOptions: string[];
  comparison: RevenueExpenseComparison;
  highlights: RevenueCompareHighlights;
  pill: { level: RevenueComparePillLevel; label: string };
  compareInsights: RevenueCompareInsight[];
  executive: {
    comparableRevenue: number;
    expense: number;
    result: number;
    efficiency: number | null;
    pendingMonths: MonthName[];
    monthCount: number;
    partialMonth: MonthName | null;
    cutoffLabel: string | null;
  };
  channels: RevenueChannelRow[];
  channelTotals: { revenue: number; hasTargets: boolean };
  expenseSeries: { months: string[]; actual: number[]; moving: number[] };
  expenseInsights: ExpenseInsightModel[];
  equilibrium: RevenueEquilibrium;
}

export function buildRevenueExpensesView(
  data: Pick<AppData, "revenue" | "expenseGroups" | "budgetGroups" | "dataQuality">,
  activeMonths: readonly MonthName[],
  filters: { start: number | null; end: number | null; dre: string },
): RevenueExpensesView;
```

It resolves auto start/end to the first and last active-month indexes (falling back
to index 0 when none), resolves a `dre` no longer present to `"all"`, and slices
with `selectMonthRange(activeMonths, start, end)`. The executive block reuses the
legacy comparable-month logic: comparable revenue counts only positive-revenue
months while expense counts the whole range. Partial-month detection and the
`DD/MM` label come from `dataQuality.baseCutoffDate`. The pill/insight/highlight
labels are produced by the domain helpers; the state selector maps them into
display-ready text using `src/core/format` (state may import domain and format).

`src/hooks/revenue-expenses.ts` exports `useRevenueExpensesView(filters)` reading
`useAppData()` and `useActiveMonths()`.

Rationale: this is the sanctioned state→hook path; the container passes filters and
receives a fully-derived view, and the blocks never import core/domain.
Alternatives: derive in the container (boundary violation) or in the hook (hooks
may not import core/domain).

### 5. Container owns filter state; blocks stay presentational

Add `src/containers/revenue-expenses-page/revenue-expenses-page.tsx`
(`"use client"`). It owns `start`, `end` as `number | null` (null = first/last
active month) and `dre` (default `"all"`), passes them to the hook, and renders:

- `RevenueExpensesFilters` — "Período inicial"/"Período final" over `monthOptions`
  and the "Grupo Omie" select over `dreOptions`.
- `RevenueExpensesKpis` — the four executive cards.
- `RevenueCompare` — heading/subtitle/notes, status pill, four highlight cards,
  comparison `ChartCanvas`, insight cards, and the monthly table.
- `RevenueChannels` — the channel table with the optional target columns.
- `ExpenseTrend` — the expense bar/moving-average chart.
- `ExpenseDiagnostics` — the cost-diagnostic insight cards.
- `RevenueEquilibrium` — summary cards, future month cards, chart, and insights.

Blocks define their own structural prop interfaces (as the Home/Inadimplência
blocks do) and receive view slices from the container. Chart models live beside the
chart blocks and export `ChartCanvasProps` builders
(`revenueExpenseComparisonChart`, `expenseTrendChart`, `revenueEquilibriumChart`).

Rationale: page-level filter state is ephemeral view state and belongs in the
container; blocks remain statically testable. Alternatives: persist filters in the
provider (legacy filters are not persisted) or put filter state in a block (harder
to compose).

### 6. `ChartCanvas` gains additive dashed-line support

Add an optional `dash?: readonly number[]` to `ChartSeries`. In `buildDatasets`,
set `borderDash: item.dash ? [...item.dash] : undefined` for line series. Include
nothing else in the config contract, so every existing chart (vertical bars,
dual-axis, horizontal bars, per-bar colors, legend toggles) is unchanged. The
equilibrium chart uses `[7, 5]` for the forecast line and `[3, 5]` for the required
line, matching `renderEquilibriumPath`.

Rationale: one static-safe component already covers bar/line/dual-axis/horizontal
charts; adding one optional array is the smallest change. Alternatives: a second
chart component (duplicates the lazy import/cleanup) or dropping the dashes
(visible parity loss).

### 7. Formatting and empty states use existing helpers

Executive KPI and insight amounts use `formatCurrency` (zero decimals); comparison
table and channel table use `formatCurrencyDetailed` (two decimals); rates use
`formatPercent` (one decimal). The efficiency delta uses the legacy
`toFixed(1).replace(".", ",")` plus " p.p.". Month selects and charts use full
month names (legacy uses `item.month`). Safe division keeps the
`denominator ? numerator / denominator : 0` semantics. Empty states: "Não há dados
no período selecionado." for the comparison with an empty range, the channel
spanning empty row, "Sem meses futuros" for the equilibrium at December, and
"Aguardando"/"—" cells for months without revenue. No fabricated figures.

Rationale: exact Intl parity and no new formatting API. Alternatives: a dedicated
formatter (redundant with `core/format`).

### 8. Testing strategy

- Domain: specs for `expenseDreOptions`, `movingAverage`, `linearTrend`,
  `expenseCategoryTotals`/`expenseVolatility`, `buildRevenueChannelRows` (shares,
  target-less channels), `revenueCompareHighlights` (latest/previous comparable,
  top category, evolution), `revenueCompareInsights` (all five kinds, missing
  inputs), `revenuePill` (all branches), and `buildRevenueEquilibrium` (forecast
  with/without history, partial month, deficit distribution, future cards, daily
  curves, December edge).
- State: `buildRevenueExpensesView` spec over the seed and a richer synthetic
  dataset asserting options/defaults, comparable vs full-range expenses, partial
  suffix, pill/insights, channel order/shares, expense series/moving average, and
  equilibrium wiring.
- Presentational: `renderToStaticMarkup` specs for filters, executive KPI notes,
  comparison pill/highlight cards/table/insights/empty state, channel columns with
  and without targets and the empty row, expense diagnostics, and equilibrium
  summary/future cards/insights.
- Chart models: assert labels, series values/colors, axes, dashed flags, and
  accessible labels for the three builders; assert existing chart models are
  unchanged.
- Container/shell: a `RevenueExpensesPage` render inside `AppProvider` asserting
  the legacy sections and seed KPI values; an `AppShell` spec confirming the
  `despesas` tab renders the screen while another tab still shows its page.
- Manual: side-by-side visual parity for all three charts, pill/highlight colors,
  channel columns, mixed partial month, and import refresh.

Rationale: matches the existing tooling and the roadmap's unit-only golden rule.
Alternatives: add jsdom/Testing Library (explicitly out of scope).

## Risks / Trade-offs

- [Highlight/pill/insight copy drifts from the legacy strings] → Keep formatting in
  blocks and assert exact seed sentences in static-render specs; compare manually.
- [Comparable-vs-full-range expense bug] → Pin the legacy rule (revenue comparable,
  expense full range) with seed and synthetic specs.
- [Partial-month suffix differs] → Derive it only from `baseCutoffDate` and test the
  in-month and out-of-month cases.
- [Equilibrium determinism vs legacy `new Date()`] → Use `baseCutoffDate` as the
  effective current date and document the intentional divergence; test explicitly.
- [Dashed-line extension breaks existing charts] → Add only `borderDash`; rerun the
  Início/Inadimplência chart model specs.
- [Large comparison table overflows] → Keep the legacy column set and responsive
  table wrappers; verify narrow widths manually.
- [DRE options drift after import] → Derive options each render and fall back a
  missing selection to `"all"`.

## Migration Plan

1. Add the pure domain helpers (expense + revenue, including equilibrium) and specs.
2. Extend `ChartCanvas` with optional dashed lines and add chart model specs.
3. Add the state selector and hook with specs.
4. Add the filters, KPI, comparison, channels, expense trend, diagnostics, and
   equilibrium blocks with static-render specs.
5. Add the `RevenueExpensesPage` container; wire the `despesas` tab in `AppShell`.
6. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then `/opsx-review`.
7. Rollback: remove the `AppShell` `despesas` branch and the new page files; the
   domain/state/chart additions are additive and no persisted shape changes.

## Open Questions

- None blocking. Exact Tailwind spacing/chart heights can be tuned during
  implementation without changing spec-level behavior.
