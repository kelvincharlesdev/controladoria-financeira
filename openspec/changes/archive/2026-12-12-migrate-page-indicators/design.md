## Context

Change 11 of the migration roadmap, depending on the pure domain (change 2) and
the shell/provider (change 4). The `indicadores` tab still renders
`PlaceholderPage`. The legacy Indicadores page is `#page-indicadores`, driven by
`renderIndicators()` plus `renderIndicatorTrend()`,
`renderExecutiveIndicatorInsights()`, `renderIndicatorHistory()`, and
`renderManagerialIndicators()`. It has two distinct halves:

1. **Liquidez e solvência** — five indicator KPI cards from `appData.indicators`,
   the `indicatorFilter` (indicator select) and `indicatorRange` (8/12/24/52-week
   window, default 12) filters, the weekly evolution line chart with dashed
   minimum/maximum target lines, the "Análise gerencial" executive insights
   (`slice(0, 4)`), and the "Histórico dos indicadores" table with a
   weekly/monthly tab (`indicatorHistoryMode`, default `"monthly"`).
2. **Indicadores gerenciais** — a `managerialMonthFilter` select over months with
   revenue, two KPI cards ("Pressão dos investimentos" and "Pressão sobre
   empréstimos"), the "Pressões sobre o faturamento" monthly percentage chart, and
   the "Leitura para decisão" insights (`slice(0, 4)`), all derived from
   `managerialMonthlySeries()`.

The pure domain already exposes the indicator primitives this page needs:
`normalizeIndicatorHistory`, `monthlyIndicatorPoints`, `indicatorSnapshot`,
`indicatorTargetStatus`, `managerialTrend`, `pctChange`, `solvencyPercentage`,
`distanceToTarget`, and `average`/`sum`/`safeDivide`. The managerial series is
already available as `buildManagerialMonthlySeries` in `core/domain/debt.ts`. What
is missing is the page-specific view logic, canonical indicator identity, a state
selector and hook, presentational blocks, and two chart configurations.

Constraints:

- Layer policy: `src/core` stays pure; only `src/core/format` may be imported by
  UI. `src/state` may import `core/domain`; `src/hooks` may import `state`;
  containers/blocks/components may not import `src/core/domain` directly.
- `AppDataProvider` remains the single writer. This screen is read-only and must
  recompute after hydration/import.
- The app is a static export. Charts must not execute Chart.js during SSR or
  `renderToStaticMarkup`; `ChartCanvas` already defers the import to `useEffect`.
- Tests are Vitest in a Node environment (no jsdom, no Testing Library); rendered
  output is checked with `renderToStaticMarkup`.
- Chart.js 4.4.7 is already pinned and isolated.

## Goals / Non-Goals

**Goals:**

- Replace the `indicadores` placeholder with the legacy "Indicadores financeiros"
  screen, including both the liquidity/solvency half and the managerial half.
- Preserve filter defaults, card values/notes, insight order/text/truncation,
  history column order and tab behavior, chart styling, empty states, and Intl
  formatting.
- Add only the missing pure derivations; reuse the existing indicator and
  managerial-series domain helpers.
- Keep the layer policy intact by bridging domain results through state and hooks.

**Non-Goals:**

- Changing indicator formulas, targets, thresholds, the import parser, or the data
  contract.
- Editing data, adding new indicators/filters/insights, redesign, exports, or the
  debt page.
- Recreating the legacy global mutable chart registry or direct DOM manipulation.
- Persisting the page filters (legacy filters are not persisted).

## Decisions

### 1. Map the legacy page one-to-one and keep the legacy labels

The new screen keeps the legacy structure and copy: the "Indicadores financeiros"
heading and description, "Liquidez e solvência" and "Histórico dos indicadores"
panels, "Análise gerencial" insights, "Indicadores gerenciais", "Pressões sobre o
faturamento", and "Leitura para decisão". Every pt-BR label, KPI note line,
comparison phrase, status pill, empty state, and number format is copied from the
legacy functions. The exact legacy oddities are reproduced, including the
`pontos percentualis` / `ponto percentual` pluralization rule (the legacy typo is
preserved verbatim), "Meta gerencial: ≥ 100%" for solvency, and the
`slice(0, 4)` insight cap.

Rationale: the roadmap requires legacy parity and the page reuses many strings
that must remain verbatim. Alternatives: introduce a new visual design or change
the KPI set (rejected; not in scope).

### 2. Canonical indicator identity by id or normalized name

The import parser emits canonical ids `current`, `dry`, `immediate`, `general`,
`solvency`, but the demo seed uses descriptive ids (`current-liquidity`,
`quick-liquidity`, ...). The legacy page hardcodes the five filter options and the
five history columns by canonical id and special-cases `solvency`. To keep parity
for imported data and keep the seed/demo usable, add to
`src/core/domain/indicators.ts`:

```ts
export const INDICATOR_KEYS = ["current", "dry", "immediate", "general", "solvency"] as const;
export type IndicatorKey = (typeof INDICATOR_KEYS)[number];

export const INDICATOR_COLUMNS: readonly { id: IndicatorKey; label: string }[];

export function canonicalIndicatorKey(
  indicator: Pick<Indicator, "id" | "name">,
): IndicatorKey | null;
```

`canonicalIndicatorKey` returns the id when it is one of the five keys, otherwise
maps the normalized name ("liquidez corrente", "liquidez seca", "liquidez
imediata", "liquidez geral", "grau de solvencia") to its key, otherwise `null`.
The filter options use the fixed canonical list (same order/labels as legacy);
selection resolves by canonical key first, then raw id, then the first indicator.
History columns are always the fixed five, filled by canonical key, so missing
indicators render "—" exactly like legacy. Solvency detection uses the canonical
key.

Rationale: a data-driven column set would silently drop a missing indicator column
and diverge from legacy; a hardcoded set that matches only raw ids would blank the
seed. Alternatives: change the seed ids (out of scope, touches persistence/tests)
or match by display name only (fragile for localized imports).

### 3. Page view built in state; blocks stay presentational

Add `src/state/app-data/indicators.ts` with `IndicatorsFilters`,
`IndicatorsView`, and `buildIndicatorsView(data, filters)`, and
`src/hooks/indicators.ts` exporting `useIndicatorsView(filters)` reading
`useAppData()`. The view is built with the domain helpers and `core/format`:

```ts
export interface IndicatorsFilters {
  indicatorId: string | null; // canonical key or raw id; null = first
  range: 8 | 12 | 24 | 52;
  historyMode: "weekly" | "monthly";
  managerialMonth: number | null; // month index; null = latest closed month
}

export interface IndicatorsView {
  indicatorOptions: { id: string; name: string }[];
  selectedIndicatorId: string | null;
  kpis: IndicatorKpiCard[]; // label, value, multi-line note, tone
  trend: IndicatorTrendModel | null; // dates, normalized values, min/max
  insights: IndicatorInsightModel[]; // level, title, text (≤ 4)
  history: {
    columns: { id: string; label: string }[];
    weekly: { rows: IndicatorHistoryRow[]; emptyLabel: string };
    monthly: { rows: IndicatorHistoryRow[]; emptyLabel: string };
  };
  managerial: {
    monthOptions: { index: number; month: string }[];
    selectedMonth: number | null;
    kpis: ManagerialKpiCard[];
    chart: { labels: string[]; investment: (number | null)[]; debt: (number | null)[] } | null;
    insights: IndicatorInsightModel[];
    emptyLabel: string | null;
  };
}
```

The state builder owns formatting into display strings, matching the
Orçamento×Realizado selector, because the legacy notes are composed sentences with
newlines and comparisons. The blocks only render the models. Rationale: the
sanctioned state→hook path lets blocks avoid importing `core/domain`; formatting in
state keeps the exact sentences reviewable in one place. Alternatives: derive in
the container (boundary violation) or in hooks (hooks may not import core/domain).

### 4. Liquidity KPIs, trend, insights, and history port deterministically

- KPI cards iterate `data.indicators`, using `indicatorSnapshot`. Value is "—" when
  latest is null; solvency renders `${formatNumber(solvencyPercentage(latest))}%`;
  others `formatNumber(latest)`. Note lines are, in order: goal, weekly variation,
  monthly variation, reading. Goal is "Meta gerencial: ≥ 100%" for solvency,
  "Meta gerencial: não definida" when `min === null` or (`max === null` and not
  solvency), else `Meta: {min} a {max}`. Weekly/monthly lines use the sign arrow
  and `formatPercent(Math.abs(v))`. Reading is "Meta atingida"/"Abaixo da meta" for
  solvency, otherwise `snapshot.status.label`. Accent follows the legacy
  no-target/status/solvency color rules.
- Trend uses `snapshot.history.slice(-range)`, formatting labels as `dd/MM/yy`
  (legacy `formatIndicatorDate`), normalizing solvency values, and adding the
  minimum and maximum target lines only when each bound is non-null.
- Executive insights port `renderExecutiveIndicatorInsights()` verbatim: first the
  highest-priority critical, else warning, else good entry (only indicators with
  `min !== null`), then improving/worsening weekly trends for indicators with a
  previous measurement, then the largest monthly movement, capped at four. Levels
  reuse `weeklyTrend` and `managerialTrend` results.
- History weekly rows group every indicator's history by UTC day
  (`date.toISOString().slice(0, 10)`), sort descending, cap at 24, and label with
  `dd/MM/yy`; monthly rows use `monthlyIndicatorPoints`, sort descending, and use
  the domain month label (e.g. `nov./2026`). Values fill the fixed five canonical
  columns; solvency appends "%". Empty tables show "Sem histórico semanal
  disponível." / "Sem fechamentos mensais disponíveis.".

Rationale: these are exact ports of pure functions; keeping them deterministic
(no `new Date()`) preserves testability and the fixed year. Alternatives: compute
inside JSX (untestable).

### 5. Managerial panel from closed months, independent of ACTIVE_MONTHS

`buildManagerialMonthlySeries` returns all twelve months; the legacy panel keeps
only rows with `revenue > 0` ("closed" months), so the builder filters on revenue
and does not consult `activeMonths`. The month options are those rows in order,
labeled by full month name; the selected index defaults to the latest closed month
unless a valid prior selection exists. For the selected month, previous is the
nearest earlier closed month. KPIs, comparison text, readings, and the insight
list port `renderManagerialIndicators()` exactly, including the dynamic
sustainable pressure (`max(0, generationBeforeDebt) / revenue`), the debt-service
composition ("Rotativo + principal/amortização + juros de empréstimos"), the
`formatCurrency` service line, and `slice(0, 4)`. The chart uses closed-month
three-letter labels and percentage values (`pressure * 100`).

If there are no closed months, the managerial KPI/chart/insight models are empty
and the block shows the legacy "Sem base para análise." note rather than
fabricating values.

Rationale: the legacy panel intentionally reads revenue-bearing months, not the
indicator date range; using `ACTIVE_MONTHS` would diverge. Alternatives: derive
from `dataQuality.baseCutoffDate` (used elsewhere but not how this panel works).

### 6. Chart models through `ChartCanvas`, with an additive `beginAtZero`

Add `indicatorTrendChart(params)` beside the indicator trend block and
`managerialPressureChart(params)` beside the pressure block. The indicator chart
uses one line series (`#2878bd`) plus dashed minimum (`#ffff8d`) and maximum
(`#16856b`) lines with `dash: [6, 5]`, omitting a target line when its bound is
null. The pressure chart uses two line series (indigo `#3559a8` for investments,
red `#ff1744` for loans) on a percent axis. Accessibility labels mirror the panel
titles.

`ChartCanvas` currently forces `beginAtZero: true` on every axis. Add an optional
`beginAtZero?: boolean` to `ChartAxis` (default `true`) and pass `false` for the
indicator trend, matching the legacy non-zero baseline. This is additive and keeps
every existing chart unchanged. The legacy `tension: 0.25` / `pointRadius: 4`
differences remain because `ChartCanvas` centralizes them at `0.3` / `3`; this is
the same accepted minor visual divergence documented for change 10.

Rationale: reuse the single static-safe chart component and preserve the baseline
that materially affects the trend reading. Alternatives: a second chart component
(duplicates lazy import/cleanup) or accepting a zero-based indicator axis (misleading
for ratios like 3.8x).

### 7. Container owns filter and tab state; blocks stay presentational

Add `src/containers/indicators-page/indicators-page.tsx` (`"use client"`) owning
`indicatorId` (default `null`), `range` (default `12`), `historyMode` (default
`"monthly"`), and `managerialMonth` (default `null`). It passes them to the hook
and renders:

- `IndicatorKpis` — the "Liquidez e solvência" panel and five cards.
- `IndicatorFilters` — "Indicador no gráfico" over the canonical options and
  "Janela semanal" over 8/12/24/52 with the legacy labels.
- `IndicatorTrend` — the "Evolução semanal" panel and line chart.
- `IndicatorInsights` — the "Análise gerencial" insight cards.
- `IndicatorHistory` — "Histórico dos indicadores" with Semanal/Mensal tabs and the
  table (mode and change handler come from the container).
- `ManagerialKpis` — "Indicadores gerenciais" heading, month select, and two cards.
- `ManagerialPressure` — the "Pressões sobre o faturamento" chart.
- `ManagerialInsights` — the "Leitura para decisão" cards.

Blocks define their own structural prop interfaces (as other pages do) and receive
view slices from the container.

Rationale: page-level filter and tab state is ephemeral view state and belongs in
the container; the data view stays statically testable. Alternatives: persist
filters in the provider (legacy filters are not persisted) or hide the whole page
in one block (harder to test).

### 8. Formatting and empty states use existing helpers

Indicator KPI values/notes and insight sentences use `formatNumber` (2 decimals)
and `formatPercent` (1); managerial debt-service amounts use `formatCurrency` (0).
Do not add a formatting helper. Empty states: the indicator KPI grid renders
nothing when there are no indicators; the trend panel renders an empty note when no
selected indicator/history exists; history tables use the two legacy empty labels;
the managerial panel shows "Sem base para análise." when no closed month exists.
No fabricated figures.

Rationale: exact Intl parity and no new formatting API. Alternatives: a dedicated
formatter (redundant with `core/format`).

### 9. Testing strategy

- Domain: extend `indicators.spec.ts` for `canonicalIndicatorKey` (canonical ids,
  seed ids by name, unknown id, accent-insensitive name) and `INDICATOR_COLUMNS`
  order.
- State: `indicators.spec.ts` over the seed and a richer synthetic dataset
  asserting KPI values/notes/tone (including solvency normalization), filter
  defaults/fallbacks, trend slicing/normalization/targets, executive insight order
  and truncation, weekly/monthly history rows and empty states, and the managerial
  panel (closed-month options, latest default, KPI notes, comparisons, chart
  series, insight order, no-closed-month empty state).
- Chart models: assert labels, series values/colors, dashed target flags, omitted
  null bounds, percent data, and accessible labels. Extend
  `chart-canvas.spec.tsx` to assert `beginAtZero` is emitted when set and defaults
  to `true`.
- Presentational: `renderToStaticMarkup` specs for the KPI grid, filters, trend
  panel, insights, history tabs/rows/empty, managerial KPIs, pressure chart, and
  managerial insights.
- Container/shell: an `IndicatorsPage` render inside `AppProvider` asserting the
  legacy headings, filter labels, seed KPI names/values, history table, managerial
  panel, and the absence of placeholder text; an `AppShell` spec confirming the
  Indicadores tab renders the screen while another unimplemented tab still shows
  its placeholder.
- Manual: side-by-side visual parity for the five KPI cards, the two charts, the
  history tabs, the managerial month select, insight truncation, and import
  refresh.

Rationale: matches the existing tooling and the roadmap's unit-only golden rule.
Alternatives: add jsdom/Testing Library (explicitly out of scope).

## Risks / Trade-offs

- [Seed indicator ids differ from parser ids] → Canonicalize by id then normalized
  name; keep fixed legacy columns; test both id shapes.
- [Note/insight copy drifts from legacy strings] → Build exact sentences in the
  state selector and assert seed sentences in state and static-render specs; compare
  manually.
- [Time-zone drift in weekly history grouping] → Reproduce the legacy
  `toISOString().slice(0, 10)` key and the existing fallback month-end dates; test
  with UTC-midnight fixtures.
- [`beginAtZero` change touches a shared chart component] → Default it to `true`,
  add it only where needed, and keep all existing chart specs green.
- [Managerial month selection invalid after import] → Fall back to the latest
  closed month when the stored index is absent; test it with a reduced dataset.
- [Legacy `managerialMonthlySeries` reads revenue-bearing months while
  `ACTIVE_MONTHS` follows expense/revenue movements] → Filter on `revenue > 0` in
  the state builder, exactly as legacy, and do not use `useActiveMonths`.
- [Chart tension/point-radius differences vs legacy] → Accept `ChartCanvas`'s
  centralized values as a documented minor visual divergence.

## Migration Plan

1. Add the canonical indicator identity/columns and their specs.
2. Add the optional `beginAtZero` axis prop and its spec.
3. Add the state selector and hook with specs.
4. Add the chart models beside the blocks and their specs.
5. Add the eight presentational blocks and their static-render specs.
6. Add the `IndicatorsPage` container; wire the `indicadores` tab in `AppShell`.
7. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then `/opsx-review`.
8. Rollback: remove the `AppShell` `indicadores` branch and the new page files; the
   domain/chart additions are additive and no persisted shape changes.

## Open Questions

- None blocking. Exact Tailwind spacing, chart heights, and tab styling can be tuned
  during implementation without changing spec-level behavior.
