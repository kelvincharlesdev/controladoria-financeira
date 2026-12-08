## Context

Change 7 of the migration roadmap, depending on the pure domain (change 2) and the
shell/provider (change 4). The `home` tab currently renders `PlaceholderPage`.
The legacy Início is the executive summary: `#page-home` (a period panel, the
`#homeKpis` grid, `#homeRevenueExpenseChart`, `#homeBudgetChart`, `#homeIndicators`,
and `#homeDelinquencyChart`) driven by `renderHome()` and `initializeHomeFilters()`.

The pure domain already provides most inputs: `revenueTotal`, `revenueTotal`-based
sums, `filterManagerialExpenseGroups`, `aggregateExpenses`, `buildDelinquencyRecords`,
`buildDelinquencyMonthlySeries`, `indicatorSnapshot`, and `solvencyPercentage`.
What is missing is (a) the Início-specific period totals and indicator status rules,
(b) a state selector bridging domain results to the UI, (c) presentational blocks,
and (d) Chart.js rendering. The legacy `renderHome()` is the parity reference for
every calculation, label, fallback, and color.

Constraints:

- Layer policy: `src/core` is pure; only `src/core/format` may be imported by UI.
  `src/state` may import core; `src/hooks` may import state; containers/blocks/
  components may not import `src/core/domain` directly. Domain results must be
  bridged through state and exposed via a hook.
- `AppDataProvider` is the single writer; Início is read-only and must recompute
  from provider data after an import or hydration.
- The app is a static export with a single client-rendered shell. Charts need the
  DOM, but `renderToStaticMarkup` tests and the static HTML pass must not execute
  Chart.js.
- Tests are Vitest in a Node environment (no jsdom, no Testing Library);
  presentational output is checked with `renderToStaticMarkup`.
- Chart.js 4.4.7 is part of the approved stack but is not installed yet; this
  change is the first chart screen, so it introduces the dependency.

## Goals / Non-Goals

**Goals:**

- Replace the `home` placeholder with the legacy Início screen.
- Preserve period defaults/normalization, KPI formulas and fallbacks, chart
  series and colors, indicator status rules, delinquency gaps, shortcut
  navigation, labels, and Intl formatting.
- Add only the missing pure derivations; reuse existing domain helpers.
- Introduce Chart.js in a client-only component that is safe for static export
  and Node tests.
- Keep the layer policy intact by bridging domain results through state/hooks.

**Non-Goals:**

- Changing revenue, expense, budget, indicator, or delinquency business rules.
- Editing data, adding indicators or periods, multi-year, or per-user settings.
- Exports ("Baixar HTML revisado"), redesign, or other screens.
- Accessibility/e2e tooling beyond the existing Vitest + manual checklist.

## Decisions

### 1. Add `chart.js` 4.4.7 pinned exactly, isolated in a client-only canvas

Add `chart.js@4.4.7` to dependencies (exact pin, matching the stack contract) and
create `src/components/chart-canvas/` as a `"use client"` component. It accepts
plain serializable props (labels, series descriptors, axis formats, accessible
label) and lazily imports `chart.js/auto` inside `useEffect`, registering the chart
and destroying it on cleanup.

The component renders a `<figure>` with a `<canvas role="img" aria-label=...>` and
a visually hidden text summary. Chart.js is never executed during render, so
`renderToStaticMarkup` and the static export produce markup without a DOM.

Rationale: dynamic `import()` inside an effect keeps Chart.js off the server-render
path and off the initial static HTML, matching the legacy CDN behavior where the
chart library loaded separately. Alternatives: static top-level import (runs during
SSR/static pass and can break Node rendering); a third-party React wrapper (adds a
package outside the approved stack).

### 2. Add a pure `src/core/domain/home.ts` for Início derivations

Add minimal pure exports beside the existing domain helpers:

```ts
export interface HomePeriodTotals {
  revenueTotal: number;   // sum of positive monthly revenue
  expenseTotal: number;   // managerial expenses over all selected months
  result: number;         // revenueTotal - expenseTotal
  margin: number | null;  // result / revenueTotal when revenueTotal > 0
  hasRevenue: boolean;    // revenueTotal > 0
}

export function homePeriodTotals(params: {
  revenue: Revenue | null | undefined;
  expenseGroups: readonly ExpenseGroup[];
  range: MonthRange;
}): HomePeriodTotals;

export interface HomeIndicatorRow {
  id: string;
  name: string;
  value: number;      // raw latest value
  normalized: number; // solvency percentage or raw numeric
  status: HealthStatus; // Adequado / Atenção / Crítico
}

export function homeIndicatorRows(indicators: readonly Indicator[]): HomeIndicatorRow[];

export function homeIndicatorStatus(
  indicator: Pick<Indicator, "id" | "min" | "max">,
  value: number,
): HealthStatus;

export interface HomeBudgetSeries {
  budget: number[];
  actual: number[];
}

export function homeBudgetSeries(
  budgetGroups: readonly BudgetGroup[],
  range: MonthRange,
): HomeBudgetSeries;
```

`homePeriodTotals` reuses `revenueTotal`, `filterManagerialExpenseGroups`, and
`aggregateExpenses` exactly as `renderHome()` does: revenue sums only positive
monthly values, expenses sum managerial groups across all selected months (so a
month with expenses but no revenue still lowers the result), and the margin is
null without positive revenue. `homeIndicatorRows` reuses `indicatorSnapshot` and
`solvencyPercentage`, filters out non-finite latest values, and preserves legacy
order. `homeIndicatorStatus` replicates the legacy `status()` closure verbatim
(good/critical/attention thresholds and pt-BR labels). `homeBudgetSeries` sums
budget-group `budget` and `actual` slots per month with the `Number(value || 0)`
fallback, without the financing filter (matching the legacy budget chart).

Rationale: the derivations are domain logic and must be unit-testable without
React; keeping them with the existing helpers avoids duplicating allowlists and
thresholds in the UI. Alternatives: derive in the container (not testable under the
Node setup, duplicates rules); inline in JSX (untestable).

### 3. Bridge through a state selector and a hook

Add `src/state/app-data/home.ts` exporting:

```ts
export interface HomeView {
  start: number;
  end: number;
  months: MonthName[];
  monthLabels: string[];           // legacy `month.slice(0, 3)`
  monthCount: number;
  totals: HomePeriodTotals;
  revenueExpense: { revenue: number[]; expense: number[] };
  budgetActual: HomeBudgetSeries;
  indicators: HomeIndicatorRow[];
  delinquency: { returned: (number | null)[]; rate: (number | null)[] };
}

export function buildHomeView(
  data: Pick<AppData, "revenue" | "expenseGroups" | "budgetGroups" | "indicators" | "delinquency">,
  start: number,
  end: number,
): HomeView;
```

It normalizes the range with `selectMonthRange(MONTHS, start, end)`, calls the pure
home helpers, builds the monthly revenue/expense arrays, and derives the
delinquency monthly series via `buildDelinquencyRecords` +
`buildDelinquencyMonthlySeries`.

Add `src/hooks/home.ts` exporting `useHomeView(start, end)` that reads
`useAppData()` and returns `buildHomeView(data, start, end)`.

Rationale: `state` may import `core/domain`, `hooks` may import `state`, and
containers may import `hooks`; this is the sanctioned path and keeps UI free of
direct core-domain imports. Alternatives: import domain in the container (boundary
violation); put derivation in `hooks` (hooks may not import core/domain).

### 4. Container owns period state; blocks stay presentational

Add `src/containers/home-page/home-page.tsx` (`"use client"`). It owns `start`
(default 0) and `end` (default `null` meaning "auto = last active month index,
falling back to Setembro only when the active-month list is empty", matching the
legacy `ACTIVE_MONTHS.at(-1) || "Setembro"` guard). The effective end follows
`useActiveMonths()` while it is auto, so it adapts to hydration/import; once the
user changes a select it becomes a fixed number. Change handlers replicate the
legacy mutation: a start after the end pushes the end, and an end before the start
pulls the start. The container accepts an optional `onNavigate(key: string)`
callback.

Presentational blocks:

- `src/blocks/home-period/` — the "Período de análise" panel with the two labeled
  selects, calling back on change.
- `src/blocks/home-kpis/` — the four KPI cards, computing display text/notes from
  the numeric totals with `formatCurrency`/`formatPercent`.
- `src/blocks/home-chart-panel/` — panel heading, subtitle, optional shortcut
  action, and a `ChartCanvas`; used for the three charts.
- `src/blocks/home-indicators/` — the "Indicadores Financeiros" panel with rows and
  statuses, or the empty state.

Rationale: page-level period state belongs in the container; blocks render props
and stay easy to statically test. Alternatives: one monolithic container (harder
to test); period state in the provider (ephemeral view state, not persisted).

### 5. Chart specs are built in blocks; the component only renders them

Each chart block builds the legacy series/colors/axis configuration and passes a
serializable model to `ChartCanvas`:

- Faturamento x Despesas: bars, `Faturamento` `#0f4c5c`, `Despesas` `#8ecae6`,
  legend top, compact number ticks.
- Orçamento x Realizado: bars, `Orçado` `#0f4c5c`, `Realizado` `#8ecae6`, legend
  top, compact number ticks.
- Inadimplência Revendedores: `Valor devolvido` bars `#0f4c5c` on the left axis and
  `Taxa de devolução` line `#245b8f` on the right percentage axis, legend top.

`ChartCanvas` centralizes legend placement, the compact tick formatter
(`M`/`K`/integer) and the percentage tick formatter, so the three panels do not
duplicate Chart.js options.

Rationale: block-level construction keeps Chart.js out of the pure layer and makes
the datasets assertable through block props. Alternatives: build options inside the
generic component (couples it to home semantics); build in state (would drag chart
concerns into the domain bridge).

### 6. Shortcut navigation flows through the shell

`AppShell` renders `<HomePage onNavigate={handleSelect} />` for the `home` tab and
keeps `PricingPage` and the placeholders for the rest. `handleSelect` already
validates keys, so the home block buttons can call `onNavigate("despesas" |
"orcamento" | "indicadores" | "cheques")` without changing the URL.

Rationale: the shell remains the single owner of the active tab; Início only
requests a target. Alternatives: have Início render other screens (duplicates
shell ownership); use anchors/URLs (the app has one route).

### 7. Formatting uses existing helpers

KPI currency uses `formatCurrency` (zero decimals), margin `formatPercent`, and
indicator values `formatNumber` (two decimals) with `"%"` for solvency and `"x"`
otherwise. Month labels use `month.slice(0, 3)` exactly as the legacy chart labels.
All numeric reads keep the `Number(value || 0)` fallback semantics through the
domain helpers.

Rationale: exact Intl parity with the legacy output and no new formatting API.
Alternatives: add a dedicated home formatter (redundant with `core/format`).

### 8. Testing strategy

- Core: specs for `homePeriodTotals` (positive-only revenue, negative result,
  margin null), `homeIndicatorRows`/`homeIndicatorStatus` (seed statuses,
  solvency normalization, critical thresholds, empty), and `homeBudgetSeries`.
- State: `buildHomeView` spec over the seed asserting range, month labels, KPI
  totals, budget series, indicator rows, and delinquency gaps.
- Presentational: `renderToStaticMarkup` specs for the period block, KPI block
  (including "Aguardando"/"—" fallbacks), chart blocks (canvas label and series
  wiring), and indicator block (statuses and empty state).
- Container/shell: a `HomePage` render inside `AppProvider` asserting the legacy
  panels; an `AppShell` spec confirming the `home` tab renders Início while the
  default tab still shows the placeholder.
- Manual: side-by-side visual parity for the three charts, legend/axis behavior,
  period changes, and shortcut navigation (no jsdom runner).

Rationale: matches the existing test tooling and the roadmap's unit-only golden
rule. Alternatives: add jsdom/Testing Library (explicitly out of scope).

## Risks / Trade-offs

- [Chart.js executes during SSR/static render and breaks Node] → Import it lazily
  inside `useEffect`; the canvas renders static markup and a spec runs
  `renderToStaticMarkup` to prove no DOM is required.
- [Chart visuals drift from the legacy options] → Centralize palette, legend, and
  tick formatters in `ChartCanvas` and verify side-by-side manually.
- [Indicator status diverges from legacy `status()`] → Dedicated
  `homeIndicatorStatus` replicating the exact thresholds, covered by specs.
- [Default end month drifts after hydration/import] → Keep `end` "auto" until the
  user changes it so it tracks the last active month; manual selection is honored.
- [Boundary violation from importing `core/domain` in UI] → All domain access goes
  through `src/state` + `src/hooks`; boundaries lint enforces it.
- [Chart.js increases the client bundle] → Lazy import keeps it out of the static
  HTML and defers it until the canvas mounts; revisit tree-shaking in hardening.
- [Large numbers overflow KPI tiles] → Keep the legacy responsive card layout with
  wrapping values; verify at narrow widths manually.
- [Chart panels render before data hydrates] → Início renders seed data first and
  recomputes from the provider, matching the shell's existing hydration behavior.

## Migration Plan

1. Add `chart.js@4.4.7` and the client-only `ChartCanvas` component with a static
   render spec.
2. Add `src/core/domain/home.ts` helpers with core specs.
3. Add `src/state/app-data/home.ts` selector with a spec, then the `useHomeView`
   hook.
4. Add the period, KPI, chart-panel, and indicators blocks with static-render specs.
5. Add the `HomePage` container and route the `home` tab in `AppShell`, wiring
   `onNavigate`; update/add shell-page specs.
6. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then
   `/opsx-review`.
7. Rollback: remove the `AppShell` home branch and the new home files; the domain
   helpers are additive, and no persisted shape changes. Removing `chart.js`
   restores the prior dependency set.

## Open Questions

- None blocking. Exact Tailwind spacing and chart heights can be tuned during
  implementation against the legacy layout without changing spec-level behavior.
