## Context

Change 8 of the migration roadmap, depending on the pure domain (change 2) and the
shell/provider (change 4). The `cheques` tab currently renders `PlaceholderPage`.
The legacy Inadimplência is `#page-cheques` ("Cheques devolvidos"), driven by
`renderCheques()`, `initializeChequeFilters()`, `renderChequeTrendChart()`,
`renderCreditorChart()`, `renderCreditorRanking()`, `renderChequeInsights()`, and
the recurring-creditor dialog helpers (`openRecurringModal()`,
`showRecurringDetail()`).

The pure domain already exposes the core delinquency math:
`buildDelinquencyRecords`, `buildDelinquencyMonthlySeries`,
`aggregateDelinquencyCreditors`, `isRecurringCreditor`,
`recurringDelinquencyCreditors`, `delinquencyTotals`, and the shared
`delinquencyRisk` thresholds. What is missing is the page-specific view logic
(available-month and creditor options, risk filtering, trend state, insight
models, concentration/ranking projections, recurring summary/detail), a state
selector and hook, presentational blocks, the recurring dialog, and two chart
configurations (one of them horizontal).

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
- Chart.js 4.4.7 is already pinned and isolated by the Início change.

## Goals / Non-Goals

**Goals:**

- Replace the `cheques` placeholder with the legacy Inadimplência screen.
- Preserve filter defaults, range slicing, KPI formulas/notes, trend wording,
  insight order/text, risk thresholds/labels, concentration/ranking ordering,
  recurring dialog behavior, empty states, and Intl formatting.
- Add only the missing pure derivations; reuse the existing domain helpers.
- Extend `ChartCanvas` additively so the horizontal concentration chart and the
  monthly dual-axis chart share the same static-safe component.
- Keep the layer policy intact by bridging domain results through state and hooks.

**Non-Goals:**

- Changing delinquency calculations, thresholds, the import parser, or the data
  contract.
- Editing data, adding new filters/insights, redesign, exports, or other screens.
- Adding jsdom, Testing Library, Playwright, or axe.

## Decisions

### 1. Map the legacy page one-to-one and keep the legacy labels

The new screen keeps the legacy `#page-cheques` structure: h1 "Cheques devolvidos"
with the existing description, the four filters, the four KPI cards, the
"Evolução mensal das devoluções" panel with its trend pill, the "Leitura gerencial"
insights, the "Concentração de devoluções" chart with the risk legend, the
"Ranking de risco" table, and the recurring-creditor dialog. The tab label stays
"Inadimplência". Every pt-BR label, note, status, empty state, and number format is
copied from `renderCheques()` and its helpers.

Rationale: the roadmap requires legacy parity, and the page reuses many strings
that must remain verbatim. Alternatives: introduce a new visual design or rename
labels (rejected; not in scope).

### 2. Extend `src/core/domain/delinquency.ts` with page-specific pure helpers

Reuse the existing aggregations and add only the derivations that are not already
present:

```ts
export type DelinquencyTrendLevel = "good" | "warning" | "critical";

export interface DelinquencyTrend {
  change: number | null;
  level: DelinquencyTrendLevel;
}

export function delinquencyTrend(
  monthly: readonly DelinquencyMonthlyPoint[],
): DelinquencyTrend;

export type DelinquencyInsightKind =
  | "highest-month"
  | "highest-impact"
  | "concentration"
  | "consolidated";

export interface DelinquencyInsight {
  kind: DelinquencyInsightKind;
  level: DelinquencyTrendLevel;
  month?: MonthName;
  rate?: number;
  returned?: number;
  creditor?: string;
  creditors?: string[];
  totalRate: number;
}

export function delinquencyInsights(
  monthly: readonly DelinquencyMonthlyPoint[],
  creditors: readonly DelinquencyCreditorAggregate[],
  totalRate: number,
): DelinquencyInsight[];

export interface DelinquencyRecurringSummary {
  count: number;
  returned: number;
  participation: number;
  averageRate: number;
}

export function delinquencyRecurringSummary(
  records: readonly DelinquencyRecord[],
  recurringCreditors: readonly DelinquencyCreditorAggregate[],
): DelinquencyRecurringSummary;

export interface DelinquencyCreditorMonth {
  month: MonthName;
  deposited: number;
  returned: number;
  rate: number;
}

export interface DelinquencyRecurringRow {
  creditor: DelinquencyCreditorAggregate;
  monthly: DelinquencyCreditorMonth[];
  share: number;
  trend: number;
  interpretation: "good" | "warning" | "critical";
}

export function buildDelinquencyRecurringRows(
  records: readonly DelinquencyRecord[],
  recurringCreditors: readonly DelinquencyCreditorAggregate[],
  range: MonthRange,
): DelinquencyRecurringRow[];

export function filterDelinquencyCreditors(
  creditors: readonly DelinquencyCreditorAggregate[],
  risk: "all" | "good" | "warning" | "critical",
): DelinquencyCreditorAggregate[];

export function delinquencyAvailableMonths(
  delinquency: readonly Delinquency[number][],
): MonthName[];

export function delinquencyCreditorNames(
  delinquency: readonly Delinquency[number][],
): string[];
```

`delinquencyTrend` replicates the legacy `recentChange` logic: use the last two
monthly points with `hasData`; when either rate is missing, return a warning with
`change: null`; otherwise `(current - previous) / (previous || 1)` with critical
above 0.15, warning above 0, and good otherwise.

`delinquencyInsights` returns numeric models in legacy order (highest month,
highest impact, concentration, consolidated). The block, not the domain, formats
the exact pt-BR sentences with `formatCurrency`/`formatPercent`. This mirrors the
Home pattern where the domain returns status/labels and blocks format display
text. `delinquencyRecurringSummary` averages creditor rates unweighted (legacy
`average()`), and participation uses total returned across the current records.
`buildDelinquencyRecurringRows` generates the per-creditor monthly points, share,
trend, and interpretation bucket so the dialog is a pure projection of the same
records. `delinquencyAvailableMonths`/`delinquencyCreditorNames` reproduce
`initializeChequeFilters()`: months present in delinquency data in calendar order,
and unique creditor names sorted with the default `.sort()`.

Rationale: these are domain calculations and must be unit-testable without React.
Alternatives: compute in the container (untestable under the Node setup, duplicates
rules) or inline in JSX (untestable).

### 3. Add a state selector and a hook that reproduce the legacy filter flow

`src/state/app-data/delinquency.ts` exports:

```ts
export type DelinquencyRiskFilter = "all" | "good" | "warning" | "critical";

export interface DelinquencyView {
  start: number;
  end: number;
  months: MonthName[];
  monthOptions: { index: number; month: MonthName }[];
  creditorOptions: string[];
  records: DelinquencyRecord[];
  monthly: DelinquencyMonthlyPoint[];
  totals: DelinquencyTotals;
  trend: DelinquencyTrend;
  creditors: DelinquencyCreditorAggregate[];
  recurringCount: number;
  insights: DelinquencyInsight[];
  concentration: {
    name: string;
    returned: number;
    rate: number;
    risk: "good" | "warning" | "critical";
  }[];
  ranking: DelinquencyCreditorAggregate[];
  recurring: DelinquencyRecurringSummary & { rows: DelinquencyRecurringRow[] };
}

export function buildDelinquencyView(
  data: Pick<AppData, "delinquency">,
  activeMonths: readonly MonthName[],
  filters: {
    start: number | null;
    end: number | null;
    creditor: string;
    risk: DelinquencyRiskFilter;
  },
): DelinquencyView;
```

It resolves auto start/end from the available month indexes (first and last),
falls back to index 0 when there are none, and resolves a creditor that is no
longer in the options to `"all"`. The range is `selectMonthRange(activeMonths,
start, end)`, matching legacy `monthRange()` (inclusive `ACTIVE_MONTHS` slice,
reversed selections accepted). `records` come from `buildDelinquencyRecords` with
the creditor filter; `monthly` from `buildDelinquencyMonthlySeries`; totals from
`delinquencyTotals`; all creditors from `aggregateDelinquencyCreditors`; then
`filterDelinquencyCreditors` applies the risk bucket. The recurring count uses
`isRecurringCreditor`; recurring rows/summary use the new domain helpers. The
concentration list is the top seven risk-filtered creditors by returned amount;
the ranking is the top twelve by rate then returned. `concentration.risk` stores
the `delinquencyRisk(rate).key`.

`src/hooks/delinquency.ts` exports `useDelinquencyView(filters)` that reads
`useAppData()` and `useActiveMonths()` and returns the selector result.

Rationale: this is the sanctioned state→hook path; the container passes filters and
receives a fully-derived view, and the blocks never import core/domain.
Alternatives: derive in the container (boundary violation) or in the hook (hooks
may not import core/domain).

### 4. Container owns filter and dialog state; blocks stay presentational

Add `src/containers/delinquency-page/delinquency-page.tsx` (`"use client"`). It
owns:

- `start`, `end` as `number | null` with `null` meaning "first/last available
  month", so the defaults follow imported data until the user changes them.
- `creditor` (default `"all"`), `risk` (default `"all"`), `recurringOpen`, and
  `selectedRecurring` (creditor name or `null`).
- A ref to the recurring KPI trigger, used to restore focus when the dialog closes.
- Handlers for the four filters and the dialog open/select/close actions.

The render tree is:

- `DelinquencyFilters` — "Período inicial"/"Período final" selects over
  `monthOptions`, "Credor" over `creditorOptions`, and "Faixa de risco".
- `DelinquencyKpis` — four cards; the recurring card is a button only when the
  count is greater than zero and forwards the trigger ref.
- `DelinquencyTrend` — panel heading, subtitle, trend pill, and monthly chart.
- `DelinquencyInsights` — ordered insight cards.
- `DelinquencyConcentration` — panel with the risk legend and horizontal chart.
- `DelinquencyRanking` — table with empty row.
- `DelinquencyRecurringDialog` — summary, list, and detail.

Blocks define their own structural prop interfaces (as the Home blocks do) and
receive view slices from the container. Chart models live beside the chart blocks
and export `ChartCanvasProps` builders (`delinquencyMonthlyChart`,
`delinquencyConcentrationChart`).

Rationale: page-level filter/modal state is ephemeral view state and belongs in
the container; blocks remain statically testable. Alternatives: persist filters in
the provider (legacy filters are not persisted across reloads) or put filter state
in a block (harder to compose).

### 5. Extend `ChartCanvas` additively for horizontal/colored bars

`ChartCanvas` currently renders a vertical dual-axis chart with one color per
series and a legend. Extend it with optional props:

```ts
export interface ChartSeries {
  // existing fields...
  colors?: readonly string[];      // per-point bars; falls back to `color`
  maxBarThickness?: number;
}

export interface ChartCanvasProps {
  // existing fields...
  indexAxis?: "x" | "y";           // default "x"
  showLegend?: boolean;            // default true
}
```

When `indexAxis === "y"`, the component builds a horizontal layout: compact value
ticks on `x`, category labels on `y`, no grid on the category axis, no custom
`yAxisID` on the dataset, and the legend hidden unless explicitly requested.
When per-point `colors` are present, they become the bar `backgroundColor`. The
existing vertical/dual-axis path is unchanged. `configKey` includes the new props
so charts rebuild when they change.

Rationale: both charts stay in one static-safe component; the alternative is a
second chart component duplicating the lazy-import and cleanup logic.

### 6. Recurring dialog follows the existing dialog conventions

The dialog is a `"use client"` block rendered by the container. It uses
`role="dialog"`, `aria-modal="true"`, an `aria-labelledby` title, and
`aria-describedby` subtitle, matching `ImportDialog`. On open it focuses the close
button and listens for Escape; a Tab focus trap keeps focus inside; closing by the
close button, backdrop click, or Escape calls the container callback, which clears
the selection and returns focus to the recurring KPI trigger. The initial detail
area is always the legacy prompt; selecting a row or "Analisar" updates the detail.
When filters/data change so the selected creditor disappears from the recurring
rows, the detail falls back to the prompt.

Rationale: preserves the legacy behavior while meeting the existing accessible
dialog pattern. Alternatives: a non-modal inline panel (changes the legacy
interaction) or an unmanaged div (focus/keyboard regressions).

### 7. Formatting and empty states use existing helpers

KPI and insight amounts use `formatCurrency` (zero decimals); ranking and chart
tooltips use `formatCurrencyDetailed` (two decimals); rates use `formatPercent`
(one decimal). Month options show full pt-BR month names; the monthly chart also
uses full month names (legacy uses `item.month`, unlike Início's three-letter
labels). Safe division keeps the `denominator ? numerator / denominator : 0`
semantics. When no creditor matches the filters the ranking shows the legacy
spanning empty row, the concentration chart has no bars, and the recurring dialog
shows its empty list. When no month has data the trend pill shows "Sem comparação
mensal válida" and the consolidated insight still renders from the zero period
rate. No fabricated figures are introduced.

Rationale: exact Intl parity and no new formatting API. Alternatives: a dedicated
delinquency formatter (redundant with `core/format`).

### 8. Testing strategy

- Domain: `delinquency.spec.ts` additions for available months/creditor names,
  risk filtering, trend (no comparison, improvement, increase over 15%), insight
  models (all four kinds, missing inputs), recurring summary, and recurring rows
  (monthly points, share, trend, interpretation buckets).
- State: `buildDelinquencyView` spec over the seed and a richer synthetic dataset
  asserting options/defaults, range slicing, totals, monthly gaps, trend, risk
  filtering, recurring count/summary, concentration top-seven order, and ranking
  order/top-twelve.
- Presentational: `renderToStaticMarkup` specs for filters, KPI notes and action
  state, trend panel/pill, insight text, concentration legend/chart label, ranking
  rows/empty state, and the recurring dialog summary/list/initial detail.
- Chart models: assert labels, series values/colors, axes, and horizontal/legend
  flags for both `ChartCanvasProps` builders.
- Container/shell: a `DelinquencyPage` render inside `AppProvider` asserting the
  legacy sections and seed KPI values; an `AppShell` spec confirming the `cheques`
  tab renders Inadimplência while the default tab still shows the placeholder.
- Manual: side-by-side visual parity for both charts, risk legend, dialog
  interaction (keyboard, Escape, backdrop, focus return), and import refresh.

Rationale: matches the existing tooling and the roadmap's unit-only golden rule.
Alternatives: add jsdom/Testing Library (explicitly out of scope).

## Risks / Trade-offs

- [Trend/insight copy drifts from the legacy strings] → Keep formatting in the
  blocks and assert the exact seed sentences in static-render specs; compare
  side-by-side manually.
- [Risk threshold drift] → Reuse the shared `delinquencyRisk` constants
  (`3%`/`5%`) and test both risk filtering and labels.
- [Legacy month-range quirk is lost] → Reproduce `ACTIVE_MONTHS.slice(first,
  last+1)` in `buildDelinquencyView` and cover reversed/partial ranges in specs.
- [Rate line gap semantics differ from Início] → Preserve the legacy coercion
  (`null * 100 = 0`) for the line while keeping the returned bar null; the chart
  model spec pins both arrays.
- [ChartCanvas extension breaks Início] → Keep the vertical path unchanged and
  rerun the existing Início chart specs plus the new horizontal model spec.
- [Dialog keyboard/focus regressions] → Implement role/aria, initial focus,
  Escape, Tab trap, backdrop close, and focus return; verify manually because the
  Node test setup cannot simulate focus.
- [Default filters become stale after import] → Resolve `null` start/end from the
  current available months and fall back to `"all"` when a creditor disappears, so
  selects never point at missing options.
- [Large ranking/insight text overflows] → Keep the legacy top-twelve and top-two
  caps and responsive table/chip wrapping; verify narrow widths manually.

## Migration Plan

1. Add the pure domain helpers and their specs.
2. Add the state selector and hook with specs.
3. Extend `ChartCanvas` and add/update chart model specs without changing Início
   behavior.
4. Add the filters, KPI, trend, insights, concentration, ranking, and recurring
   dialog blocks with static-render specs.
5. Add the `DelinquencyPage` container; wire the `cheques` tab in `AppShell`.
6. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then
   `/opsx-review`.
7. Rollback: remove the `AppShell` `cheques` branch and the new delinquency files;
   the domain/state additions are additive and no persisted shape changes.

## Open Questions

- None blocking. Exact Tailwind spacing/height and whether the concentration chart
  needs a fixed min-height can be tuned during implementation without changing
  spec-level behavior.
