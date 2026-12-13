## 1. Domain contracts and shared chart primitive

- [x] 1.1 Add `INDICATOR_KEYS`, `IndicatorKey`, `INDICATOR_COLUMNS`, and `canonicalIndicatorKey(indicator)` to `src/core/domain/indicators.ts`, matching canonical ids first and normalized display names second, with `null` for unknown indicators.
- [x] 1.2 Extend `src/core/domain/indicators.spec.ts` for canonical ids, seed descriptive ids resolved by name, accent-insensitive names, unknown ids, and the `INDICATOR_COLUMNS` order/labels.
- [x] 1.3 Add an optional `beginAtZero?: boolean` to `ChartAxis` in `src/components/chart-canvas/chart-canvas.tsx`, defaulting to `true` for a missing value, and pass it through to each scale.
- [x] 1.4 Extend `src/components/chart-canvas/chart-canvas.spec.tsx` to assert the default and explicit `beginAtZero` behavior without changing existing chart assertions.

## 2. State selector and hook

- [x] 2.1 Add `src/state/app-data/indicators.ts` with `IndicatorsFilters`, the KPI/trend/insight/history/managerial model interfaces, and `buildIndicatorsView(data, filters)`.
- [x] 2.2 Implement indicator option building from `INDICATOR_COLUMNS`, selection resolution (canonical key, then raw id, then first), and the KPI card models with goal/weekly/monthly/reading lines, solvency normalization, and accent tones.
- [x] 2.3 Implement the trend model (`snapshot.history.slice(-range)`, solvency normalization, min/max bounds) and the executive insight models in legacy order with the four-card cap.
- [x] 2.4 Implement the weekly and monthly history models using the fixed canonical columns, descending sort, weekly 24-row cap, `dd/MM/yy` weekly labels, month labels, solvency "%", "—" for missing values, and the two legacy empty labels.
- [x] 2.5 Implement the managerial model with `buildManagerialMonthlySeries`: closed-month options (`revenue > 0`), latest-default selection with valid-selection fallback, both KPI cards and notes, the percentage chart series, the ordered decision insights with the four-card cap, and the "Sem base para análise." empty flag.
- [x] 2.6 Add `src/state/app-data/indicators.spec.ts` over the seed and a richer synthetic dataset covering KPI notes/tones, filter defaults/fallbacks, trend slicing/targets, insight order/cap, history rows/empty states, managerial options/KPIs/chart/insights, and no-closed-month behavior.
- [x] 2.7 Add `src/hooks/indicators.ts` exporting `useIndicatorsView(filters)` reading `useAppData()`; export it from the hooks and state barrels.

## 3. Chart models

- [x] 3.1 Add `indicatorTrendChart(model)` beside the indicator trend block with the `#2878bd` measurement line, dashed `#ffff8d` minimum and `#16856b` maximum lines (`dash: [6, 5]`), omitted null bounds, `beginAtZero: false`, and an accessible label.
- [x] 3.2 Add `managerialPressureChart(model)` beside the pressure block with the indigo `#3559a8` investment line, red `#ff1744` loan line, percentage data, and a percent axis with an accessible label.
- [x] 3.3 Add chart-model specs asserting labels, series values/colors, dashed target flags, omitted null bounds, percent data, `beginAtZero`, and accessible labels.

## 4. Liquidity and solvency blocks

- [x] 4.1 Add `src/blocks/indicator-kpis/` rendering the "Liquidez e solvência" panel, subtitle, and five KPI cards with multi-line notes and accent colors.
- [x] 4.2 Add `src/blocks/indicator-filters/` with the "Indicador no gráfico" and "Janela semanal" selects using the legacy option labels.
- [x] 4.3 Add `src/blocks/indicator-trend/` rendering the "Evolução semanal" panel, subtitle, and chart, including an empty state when no measurement exists.
- [x] 4.4 Add `src/blocks/indicator-insights/` rendering the "Análise gerencial" insight cards in order with level styling.
- [x] 4.5 Add `src/blocks/indicator-history/` with the "Histórico dos indicadores" panel, Semanal/Mensal tabs, fixed five-column header, rows, bold month labels, and the two empty states.
- [x] 4.6 Add `renderToStaticMarkup` specs for the KPI grid, filters, trend panel/empty, insights, and history tabs/rows/empty states.

## 5. Managerial blocks

- [x] 5.1 Add `src/blocks/managerial-kpis/` rendering the "Indicadores gerenciais" heading, subtitle, "Mês analisado" select, and the two pressure KPI cards, or the "Sem base para análise." empty state.
- [x] 5.2 Add `src/blocks/managerial-pressure/` rendering the "Pressões sobre o faturamento" panel and chart.
- [x] 5.3 Add `src/blocks/managerial-insights/` rendering the "Leitura para decisão" insight cards in order with level styling.
- [x] 5.4 Add `renderToStaticMarkup` specs for the managerial KPIs/filter/empty state, pressure chart panel, and decision insights.

## 6. Container and shell wiring

- [x] 6.1 Add `src/containers/indicators-page/` (`"use client"`) owning the indicator, window, history-mode, and managerial-month state, and composing the eight blocks.
- [x] 6.2 Add an `IndicatorsPage` render spec inside `AppProvider` asserting the legacy headings, filter labels, seed KPI names/values, history table, managerial panel, and the absence of placeholder text.
- [x] 6.3 Update `src/containers/app-shell/app-shell.tsx` to render `IndicatorsPage` for the `indicadores` tab while keeping the remaining placeholders.
- [x] 6.4 Add/adjust `AppShell` specs to confirm the Indicadores tab renders the screen and another unimplemented tab still renders its placeholder.

## 7. Verification

- [x] 7.1 Run `pnpm typecheck` and fix any type errors.
- [x] 7.2 Run `pnpm lint` and resolve any boundary, unused, or jsx-a11y findings.
- [x] 7.3 Run `pnpm test` and confirm all domain, state, chart, block, container, and shell specs pass.
- [x] 7.4 Run `pnpm build` and confirm the static export succeeds.
- [x] 7.5 Perform the manual parity checklist against the legacy page: five KPI cards/notes, both filters, trend target bands, executive insights, weekly/monthly history tabs, managerial month select/KPIs/chart/insights, insight caps, and import refresh.
- [ ] 7.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
