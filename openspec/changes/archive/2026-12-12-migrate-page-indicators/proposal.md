## Why

The shell, the pure domain, and the Início, Inadimplência, Faturamento×Despesas,
Orçamento×Realizado, and Precificação screens have landed, but the Indicadores
(`indicadores`) tab still renders the generic placeholder. This screen is the
roadmap's liquidity-and-solvency view: it turns the imported indicator history into
per-indicator KPI cards, a weekly evolution chart with target bands, executive
insights, and a weekly/monthly history table, plus the legacy month-by-month
managerial pressure panel. The migration cannot be considered complete while this
mandatory screen is missing.

## What Changes

- Add the Indicadores screen for the `indicadores` tab, replacing its placeholder
  with the legacy "Indicadores financeiros" page: heading and description, the
  "Liquidez e solvência" panel with five indicator KPI cards, the "Indicador no
  gráfico" and "Janela semanal" filters, the "Evolução semanal" line chart with
  dashed minimum/maximum target lines, the "Análise gerencial" executive insights,
  and the "Histórico dos indicadores" panel with Semanal/Mensal tabs and table.
- Include the legacy "Indicadores gerenciais" panel: "Mês analisado" select over
  the closed months with revenue, the "Pressão dos investimentos" and "Pressão
  sobre empréstimos" KPI cards with their comparison notes, the "Pressões sobre o
  faturamento" monthly percentage chart, and the "Leitura para decisão" insights.
- Own the ephemeral page filters in a client container: the chart indicator
  (defaults to the first available indicator), the weekly window (8/12/24/52,
  default 12), the history mode (Semanal/Mensal, default Mensal), and the
  managerial month (defaults to the latest closed month with revenue).
- Bridge the existing pure indicator helpers (`normalizeIndicatorHistory`,
  `monthlyIndicatorPoints`, `indicatorSnapshot`, `solvencyPercentage`,
  `managerialTrend`) and the managerial series (`buildManagerialMonthlySeries`)
  through a state selector and hook, adding only the missing page derivations:
  canonical indicator identity, KPI card models, executive insight models, history
  table models, and managerial KPI/chart/insight models.
- Render two charts through the existing client-only `ChartCanvas`: the weekly
  indicator line with target lines, and the managerial pressure line. Add an
  optional per-axis `beginAtZero` to `ChartCanvas` so the indicator trend can keep
  the legacy non-zero baseline without changing existing charts.
- Preserve legacy pt-BR labels, KPI notes, comparison wording, threshold colors and
  status semantics, insight order and truncation, history column order, empty
  states, and Intl formatting: `formatNumber` (2 decimals),
  `formatPercent` (1), `formatCurrency` (0).
- **Non-goals**: no data editing, new indicator formulas or thresholds, redesign,
  exports, changes to the import/parsing pipeline, persistence, seed, the debt page,
  or the other six screens. Do not reintroduce the legacy global mutable chart
  state or direct DOM manipulation.

## Capabilities

### New Capabilities

- `indicators-page`: the Indicadores screen — the five indicator KPI cards, the
  indicator and weekly-window filters, the weekly evolution chart with target bands,
  the executive insights, the weekly/monthly history table with tabs, the managerial
  month panel with pressure KPIs, percentage chart, and decision insights, empty
  states, and readings derived from the imported provider data.

### Modified Capabilities

<!-- None. Existing app-shell tab targets, domain, persistence, chart behavior, and
the other page specs are consumed unchanged; the ChartCanvas beginAtZero addition is
additive and defaults to the current behavior. -->

## Impact

- New code: `src/containers/indicators-page/` (screen container and filter state),
  `src/blocks/` for indicator KPIs, filters, trend chart, executive insights,
  history table, managerial KPIs, pressure chart, and managerial insights,
  `src/state/app-data/indicators.ts` with a spec, `src/hooks/indicators.ts`, and
  chart models beside the chart blocks.
- Modified: `src/core/domain/indicators.ts` for the canonical indicator
  identity/column constants plus specs; `src/components/chart-canvas/` for the
  optional `beginAtZero` axis prop; `src/containers/app-shell/app-shell.tsx` renders
  the new container for the `indicadores` tab while keeping the remaining
  placeholders; `src/hooks/index.ts` and `src/state/app-data` barrels export the new
  selector and hook.
- Dependencies: none added. Chart.js 4.4.7 is already pinned.
- Unchanged: import pipeline, persistence envelope/migrations, seed, business
  thresholds, pricing, Início, Inadimplência, Faturamento×Despesas,
  Orçamento×Realizado, and the remaining screens.
- Privacy: the screen renders only data already held by the provider; no workbook
  bytes or private fixtures are added or bundled.
