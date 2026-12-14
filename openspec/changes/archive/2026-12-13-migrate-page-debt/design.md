## Context

Change 12 of the migration roadmap, depending on the pure domain (change 2), the
import pipeline (change 3), and the shell/provider (change 4). The `endividamento`
tab still renders `PlaceholderPage`. The legacy page is `#page-endividamento`,
driven by two functions that read different sources:

1. **`renderDebtAnalysis()`** — uses `managerialMonthlySeries()` (the
   `ManagerialMonthRow[]` already produced by `buildManagerialMonthlySeries`). It
   keeps rows with revenue, debt service, or expense movement, separates the live
   current month (`new Date().getMonth()`) from the closed months, then renders the
   period pill, four consolidated KPI cards, the health/target/new-debt panels, the
   monthly evolution table, and the method note.
2. **`renderDebtProjection()`** — uses `appData.debtProjection`
   (`{ institutions: string[], months: { month: "YYYY-MM", values: number[],
   total: number }[] }`) to render five projection KPI cards, a monthly line chart,
   a horizontal per-institution bar chart, the annual summary, institution exposure,
   and the detailed monthly flow. Institution count is whatever the parser found
   (5+G in the new layout, 6+H in the legacy capture); nothing may be hardcoded.

The pure domain already exposes `buildManagerialMonthlySeries` and
`evaluateDebtHealth` (pressure ≤ 5%, coverage ≥ 1.20x, weak months < 1.00x,
new-debt eligibility). `debtProjection` is already parsed, validated by Zod, seeded,
persisted, and imported. What is missing is the page-specific view logic, a state
selector and hook, presentational blocks, two chart configurations, and the additive
`ChartCanvas` options the projection charts need.

Constraints:

- Layer policy: `src/core` stays pure; only `src/core/format` may be imported by UI.
  `src/state` may import `core/domain`; `src/hooks` may import `state`;
  containers/blocks/components may not import `src/core/domain` directly.
- `AppDataProvider` remains the single writer. This screen is read-only and must
  recompute after hydration/import.
- The app is a static export and tests run in Node (`renderToStaticMarkup`), so
  charts must not execute Chart.js during SSR.
- Chart.js 4.4.7 is already pinned and isolated behind `ChartCanvas`.
- Year 2026 is fixed; avoid live wall-clock time for determinism.

## Goals / Non-Goals

**Goals:**

- Replace the `endividamento` placeholder with the legacy "Gestão do endividamento"
  screen, covering both the consolidated analysis and the installment projection.
- Preserve filter-free page behavior, KPI values/notes/colors, the health verdict
  copy and weak-month sentence, the threshold-colored table, the method note, the
  projection KPI labels/detail lines, currency formatting, and empty states.
- Reuse the existing debt/health domain helpers and provider `debtProjection`; add
  only the page-specific derivations.
- Keep the layer policy intact by bridging domain results through state and hooks,
  and keep blocks presentational.

**Non-Goals:**

- Changing debt formulas, thresholds, the parser, the data contract, or persistence.
- Adding filters, editing, exports, redesign, or any other screen.
- Recreating the legacy global chart registry or direct DOM manipulation.
- Deriving the projection "period subtitle" from data if that would diverge from the
  legacy static copy.

## Decisions

### 1. Port the legacy page one-to-one and keep the legacy copy verbatim

The screen keeps the legacy structure and strings: the "Gestão do endividamento"
heading and description, period pill, the four KPI labels/notes, the three panels,
the evolution table columns and footnote, the method note, and the projection
heading/subtitle, KPI labels/detail lines, table headers, and closing criterion note.
Exact oddities are reproduced (e.g. "mês(es) fechado(s)", "Geração antes da dívida*",
the weakest-month comma list). Rationale: the roadmap requires parity and these
strings are parity surface. Alternatives: reword for clarity (rejected; not in
scope).

### 2. Deterministic closed/partial month from `baseCutoffDate`

The legacy uses `new Date().getMonth()` as the reference "current" month: months
before it are closed and the matching table row is labeled "(parcial)". A live clock
is non-deterministic and the app fixes 2026. The state builder derives
`referenceMonthIndex` from the month of `dataQuality.baseCutoffDate` (the as-of date
already used by `budget`/`revenue-expenses`), treating that month as partial. If the
cutoff is missing or invalid, it uses `12` (the whole year closed).

```ts
function referenceMonthIndex(baseCutoffDate: string | null | undefined): number {
  const match = /^(\d{4})-(\d{2})-\d{2}/.exec(baseCutoffDate ?? "");
  if (!match) return 12;
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? month - 1 : 12;
}
```

Consolidated metrics call `evaluateDebtHealth({ rows, referenceMonthIndex })`. This
moves the legacy criteria into the tested domain helper and keeps the page free of
`new Date()`.

Rationale: reproducible, aligned with the rest of the app, and still faithful to the
legacy "imported as-of month is partial" behavior at import time. Alternatives: use
the real clock (breaks determinism/tests) or `ACTIVE_MONTHS` (it follows movement,
not the as-of month, and would mislabel the partial month).

### 3. Page view built in state; blocks stay presentational

Add `src/state/app-data/debt.ts` with the model interfaces and
`buildDebtView(data)`, plus `src/hooks/debt.ts` exporting `useDebtView()` reading
`useAppData()`. The view owns all formatting and threshold classification so blocks
stay presentational and reviewable in one place:

```ts
type DebtTone = "blue" | "indigo" | "green" | "yellow" | "red";

interface DebtKpiCard { label: string; value: string; note: string; tone: DebtTone }

interface DebtMonthlyRow {
  month: string;              // "Janeiro" or "Janeiro (parcial)"
  revenue: string;
  debtService: string;
  pressure: string;           // "—" or formatPercent
  pressureTone: DebtTone | null;
  generation: string;         // "—" or formatCurrency
  coverage: string;           // "—" or `${formatNumber}x`
  coverageTone: DebtTone | null;
}

interface DebtHealthModel {
  tone: DebtTone;
  headline: string;
  copy: string;
  averages: { debtService: string; revenue: string };
}

interface DebtNewDebtModel { allowed: boolean; headline: string; copy: string }

interface DebtAnalysisModel {
  periodPill: string;
  healthSubtitle: string;
  kpis: DebtKpiCard[];
  health: DebtHealthModel;
  newDebt: DebtNewDebtModel;
  monthlyRows: DebtMonthlyRow[];
  methodNote: string;
}

interface DebtProjectionModel {
  kpis: { label: string; value: string; detail: string }[];
  lineChart: { labels: string[]; totals: number[] };
  institutionChart: { labels: string[]; totals: number[] };
  yearRows: { year: string; total: string; average: string; peak: string }[];
  institutionRows: { name: string; total: string; lastMonth: string }[];
  detail: { institutions: string[]; rows: { month: string; values: string[]; total: string }[] };
}

interface DebtView {
  analysis: DebtAnalysisModel;
  projection: DebtProjectionModel | null; // null when absent/empty
}
```

Rationale: the sanctioned state→hook path lets blocks avoid importing
`core/domain`, and formatting in state matches the Orçamento/Indicadores selectors.
Alternatives: derive in the container (boundary violation) or in hooks (hooks may not
import `core/domain`).

### 4. Analysis models port deterministically

- Movement rows: `buildManagerialMonthlySeries` filtered to
  `revenue > 0 || debtService > 0 || totalExpenses > 0`.
- Period pill: `${firstMovementMonth} a ${lastMovementMonth} · conforme base
  importada`, or `Aguardando dados · conforme base importada`.
- Health subtitle: `Análise consolidada dos meses fechados até ${lastMovementMonth}`.
- KPIs and health/new-debt copy use `evaluateDebtHealth` results (`healthy`,
  `warning`, `weakMonths`, `pressure`, `coverage`, `averageRevenue`,
  `averageDebt`). `fmtCoverage` returns "—" for non-finite, else
  `${formatNumber(value)}x`.
- Table rows use the legacy per-row pressure/coverage thresholds for colors and the
  `referenceMonthIndex` for the "(parcial)" label; the table lists movement rows.
- Method note is the JS-rendered legacy text (the live version), not the static HTML.

Rationale: exact behavior with a deterministic reference month and no live clock.
Alternatives: re-derive criteria in the page (duplicates tested domain logic).

### 5. Projection models port from `debtProjection`

`buildDebtView` reads `data.debtProjection`; if absent or `months.length === 0`,
returns `projection: null`. Otherwise it builds:

- Month labels with a local pt-BR `Intl.DateTimeFormat({ month: "short",
  year: "2-digit" })` on `new Date(year, month - 1, 1)` (mirrors the legacy
  `monthLabel`).
- Five KPIs: total future, initial, peak (with label), last, and initial − final.
- Institution totals and last positive month (`"-"` if none).
- Year grouping with total, monthly average, and max.
- Detail rows: institution values plus the bold total.
- Chart numeric series: monthly totals, and institution totals sorted descending.

Rationale: data-driven and institution-count agnostic, satisfying the 5+G/6+H
requirement. Alternatives: hardcode five institutions (breaks 6+H) or read raw
workbook cells in the UI (boundary and privacy violation).

### 6. ChartCanvas additive options for currency and fill

The projection charts need formatting and fill that `ChartCanvas` lacks. Add
additive options with safe defaults:

- `ChartSeries.background?: string` — overrides `backgroundColor` (line fill area
  `rgba(255,23,68,.10)`, bar fill `#ffff8d`).
- `ChartSeries.fill?: boolean` — sets line `fill` (default `false`, so every
  existing chart is unchanged).
- `ChartAxisFormat` gains `"currency"` — ticks and tooltip use `formatCurrency`
  (zero decimals), matching the legacy `money()`.

The line chart uses one red `#ff1744` line with `fill`/translucent `background` and a
currency axis; the bar chart is horizontal (`indexAxis: "y"`) with yellow bars
(`background "#ffff8d"`, border `#d6c900`) and a currency axis. Accessibility labels
mirror the panel titles.

Rationale: the legacy projection uses area fill and zero-decimal currency ticks; the
additions are opt-in and keep all current chart specs green. Alternatives: accept
compact/detailed-currency divergence (less parity) or a second chart component
(duplicates lazy import/cleanup).

### 7. Container owns only composition; page has no filters

The legacy Endividamento page has no filters. Add
`src/containers/debt-page/debt-page.tsx` (`"use client"`) that calls `useDebtView()`
and composes: heading + period pill, `DebtAnalysisKpis`, `DebtHealthCard`,
`DebtTargetCard`, `DebtNewDebtCard`, `DebtMonthlyTable`, `DebtMethodNote`, then
`DebtProjectionKpis`, `DebtProjectionCharts`, `DebtAnnualSummary`,
`DebtInstitutionExposure`, and `DebtDetailFlow` when projection exists. Blocks define
their own structural prop interfaces, as other pages do.

Rationale: no ephemeral state is needed; composition stays thin and testable.
Alternatives: persist a selected month (not legacy) or merge everything into one
block (harder to test).

### 8. Formatting and empty states use existing helpers

Monetary values use `formatCurrency` (0), rates `formatPercent` (1), ratios
`formatNumber` (2) + `x`; do not add a formatting helper for numbers. The projection
month label is a local `Intl` call because no existing helper emits the legacy
`{ month: "short", year: "2-digit" }` shape. Empty states: the analysis always
renders from the expense/revenue base (legacy shows zeros/"Sem base" rather than
hiding), and the projection section shows an empty note when `projection` is null.
No fabricated figures.

Rationale: exact Intl parity and no new formatting API surface. Alternatives: a new
formatter in `core/format` (unnecessary for a single page label).

### 9. Testing strategy

- State: `debt.spec.ts` over the seed and a richer synthetic dataset asserting
  reference-month derivation (cutoff month partial, cutoff after movement, missing
  cutoff), KPI values/notes/tones, health verdict/copy/weak months, target/new-debt
  eligibility, table rows/partial label/threshold tones, and projection KPIs, month
  labels, institution/ annual/detail rows, charts, and the absent-projection empty
  state.
- ChartCanvas: extend `chart-canvas.spec.tsx` for `currency` ticks/tooltip, line
  `fill`, and `background` overrides, without changing existing assertions.
- Chart models: assert labels, series values/colors/fill/background, axes format,
  sorted institution totals, and accessible labels.
- Presentational: `renderToStaticMarkup` specs for the analysis KPIs, health/target/
  new-debt panels, monthly table, method note, projection KPIs, charts, and the three
  tables.
- Container/shell: a `DebtPage` render inside `AppProvider` asserting the legacy
  headings, seed rows, and absence of placeholder text; an `AppShell` spec confirming
  the Endividamento tab renders the screen while an unimplemented tab still shows its
  placeholder.
- Manual: side-by-side parity for the KPI cards, health/target/new-debt copy, table
  colors and partial label, both projection charts, and the three projection tables;
  verify with a 5-institution and a derived 6-institution fixture.

Rationale: matches the existing tooling and the roadmap's unit-only golden rule.
Alternatives: add jsdom/Testing Library (explicitly out of scope).

## Risks / Trade-offs

- [Live-clock divergence] → Use `baseCutoffDate` as the deterministic reference month
  and test all three cutoff cases; document that the partial month is the import
  cutoff month, not wall-clock today.
- [Seed has an early cutoff] → The seed's `baseCutoffDate` is 2026-01-01, so the seed
  page shows an empty consolidated base; this is expected and matches "as of
  January". Rich parity is verified with synthetic imported-shaped data.
- [Legacy copy drift] → Build exact sentences in the state selector and assert them
  in state and static-render specs; compare manually.
- [Intl month-label differences] → Reuse the legacy options exactly
  (`{ month: "short", year: "2-digit" }`) and assert the expected output in the
  runtime.
- [ChartCanvas additions touch a shared component] → Default `fill` to `false`,
  gate `background`/`currency` to the new charts, and keep existing chart specs green.
- [Projection data can be absent] → Return `projection: null` and render an empty
  note; never fabricate values or crash.
- [Dynamic institution count] → Never hardcode counts; loop over
  `institutions`/`values` and test with 5- and 6-institution payloads.
- [Static export chart execution] → Continue routing every chart through the existing
  client-only `ChartCanvas`; no direct Chart.js import in blocks.

## Migration Plan

1. Add the additive `ChartCanvas` options (`fill`, `background`, `currency`) and
   specs.
2. Add the state selector and hook with specs (analysis + projection).
3. Add the chart models beside the projection blocks and their specs.
4. Add the analysis blocks (KPIs, health, target, new-debt, monthly table, method
   note) with static-render specs.
5. Add the projection blocks (KPIs, charts, annual summary, institution exposure,
   detail flow) with static-render specs.
6. Add the `DebtPage` container; wire the `endividamento` tab in `AppShell`.
7. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then `/opsx-review`.
8. Rollback: remove the `AppShell` `endividamento` branch and the new page files; the
   ChartCanvas additions are additive and no persisted shape changes.

## Open Questions

- None blocking. Exact Tailwind spacing, chart heights, and table styling can be tuned
  during implementation without changing spec-level behavior.
