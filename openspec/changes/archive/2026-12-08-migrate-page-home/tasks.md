## 1. Dependency and chart canvas

- [x] 1.1 Add `chart.js` 4.4.7 as an exact-pinned dependency and install it with pnpm.
- [x] 1.2 Add `src/components/chart-canvas/` (`"use client"`) with plain serializable props (labels, series, axis formats, accessible label), lazy `import("chart.js/auto")` inside `useEffect`, and chart destroy on cleanup.
- [x] 1.3 Render a `<figure>`/`<canvas role="img">` with an accessible label and a visually hidden text summary; centralize legend placement, compact `M`/`K` tick formatting, and percentage tick formatting.
- [x] 1.4 Add a `renderToStaticMarkup` spec proving the canvas markup renders with its accessible label and without a DOM or Chart.js execution.

## 2. Pure domain helpers

- [x] 2.1 Add `HomePeriodTotals` and `homePeriodTotals({ revenue, expenseGroups, range })` to `src/core/domain/home.ts`, reusing `revenueTotal`, `filterManagerialExpenseGroups`, and `aggregateExpenses` with positive-only revenue, managerial expenses, result, and null margin without revenue.
- [x] 2.2 Add `HomeIndicatorRow`, `homeIndicatorRows(indicators)`, and `homeIndicatorStatus(indicator, value)` replicating the legacy `status()` thresholds/labels and `solvencyPercentage` normalization; filter non-finite latest values and cap at five rows where consumed.
- [x] 2.3 Add `HomeBudgetSeries` and `homeBudgetSeries(budgetGroups, range)` summing budget and actual slots per month with `Number(value || 0)`, without a financing filter.
- [x] 2.4 Export the new helpers from `src/core/domain/index.ts`.
- [x] 2.5 Add `src/core/domain/home.spec.ts` covering seed KPI totals, negative result, no-revenue fallbacks, seed indicator statuses, solvency normalization, critical thresholds, empty indicators, and budget/actual series.

## 3. State selector and hook

- [x] 3.1 Add `src/state/app-data/home.ts` with `HomeView` and `buildHomeView(data, start, end)` that normalizes the range, composes the domain helpers, builds revenue/expense and budget arrays, and derives delinquency gained via `buildDelinquencyRecords` + `buildDelinquencyMonthlySeries`.
- [x] 3.2 Add `src/state/app-data/home.spec.ts` asserting range normalization, month labels (`slice(0, 3)`), KPI totals, budget series, indicator rows, and delinquency null gaps over the seed.
- [x] 3.3 Add `src/hooks/home.ts` exporting `useHomeView(start, end)` that reads `useAppData()` and returns the selector result; export it from the hooks barrel.

## 4. Presentational blocks

- [x] 4.1 Add `src/blocks/home-period/` with the "Período de análise" panel, labeled "Mês inicial"/"Mês final" selects over `MONTHS`, and change callbacks.
- [x] 4.2 Add `src/blocks/home-kpis/` with the four KPI cards, `formatCurrency`/`formatPercent` formatting, month-count note, and the "Aguardando"/"—"/"Sem faturamento comparável" fallbacks.
- [x] 4.3 Add `src/blocks/home-chart-panel/` with the panel heading, subtitle, optional shortcut action, and `ChartCanvas`, building the legacy series/colors/axes for revenue×expense, budget×actual, and delinquency.
- [x] 4.4 Add `src/blocks/home-indicators/` with the "Indicadores Financeiros" rows (`formatNumber` with `%`/`x`), status labels, and the "Sem indicadores disponíveis." empty state.
- [x] 4.5 Add `renderToStaticMarkup` specs for the period, KPI, chart, and indicator blocks covering labels, formatted values, fallbacks, statuses, and empty state.

## 5. Container and shell wiring

- [x] 5.1 Add `src/containers/home-page/` (`"use client"`) owning start (default 0) and auto end (last active month, fallback Setembro), legacy select mutation, an optional `onNavigate` callback, and composing the period, KPI, chart, and indicator blocks.
- [x] 5.2 Wire the panel shortcuts to `onNavigate("despesas" | "orcamento" | "indicadores" | "cheques")`.
- [x] 5.3 Add a `HomePage` render spec inside `AppProvider` asserting the legacy panels, KPI values, and absence of placeholder text.
- [x] 5.4 Update `src/containers/app-shell/app-shell.tsx` to render `HomePage` for the `home` tab, pass `handleSelect` as `onNavigate`, and keep `PricingPage` and the placeholders for the other tabs.
- [x] 5.5 Add/adjust `AppShell` specs to confirm the `home` tab renders Início while the default tab still shows the placeholder.

## 6. Verification

- [x] 6.1 Run `pnpm typecheck` and fix any type errors.
- [x] 6.2 Run `pnpm lint` and resolve any boundary or a11y findings.
- [x] 6.3 Run `pnpm test` and confirm all home, state, and shell specs pass.
- [x] 6.4 Run `pnpm build` and confirm the static export succeeds.
- [x] 6.5 Perform the manual parity checklist: default Janeiro–last active month, period changes and normalization, seed KPI values, both bar charts, indicator statuses, delinquency gaps, and shortcut navigation.
- [x] 6.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
