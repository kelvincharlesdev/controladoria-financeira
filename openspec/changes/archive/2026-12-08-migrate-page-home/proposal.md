## Why

The shell, provider, and pure domain landed in earlier changes, but the Início
(`home`) tab still renders the generic placeholder. Início is the executive entry
point of the legacy dashboard: it is the only screen that ties revenue, expenses,
budget execution, indicators, and delinquency together for the selected period.
Leaving it as a placeholder keeps one of the seven required screens unavailable.

## What Changes

- Add the Início screen for the `home` tab, replacing its placeholder with the
  legacy executive layout: analysis-period selector, four KPI cards, two monthly
  bar charts, the latest-indicator list, and the delinquency chart.
- Own the analysis period (start/end month) in a client container. Default to
  Janeiro through the last active month (falling back to Setembro), normalize the
  range, and keep the legacy select behavior (changing start past end pushes end,
  and vice versa). The KPI note shows the selected month count.
- Reuse existing pure domain helpers for revenue totals, managerial expense
  aggregation, budget/actual monthly sums, indicator snapshots, and delinquency
  monthly series. Add only the missing home-specific derivations (period KPI
  totals and the legacy summary indicator status) as pure, tested functions.
- Render three charts with Chart.js 4.4.7: Faturamento x Despesas (bars),
  Orçamento x Realizado (bars), and Inadimplência Revendedores (returned-value
  bars plus a return-rate line on a secondary axis). Add `chart.js` pinned exactly
  and isolate it in a client-only canvas component so the static export and Node
  tests never execute it during render.
- Wire the panel shortcuts ("Abrir análise ↗", "Ver todos ↗", "Ver
  inadimplência ↗") to switch the shell's active tab, matching the legacy page
  navigation without changing the URL.
- Preserve legacy pt-BR labels, KPI fallbacks ("Aguardando", "—", and the
  revenue-vs-expense notes), indicator status wording (Adequado/Atenção/Crítico),
  month abbreviations, and Intl formatting: `formatCurrency` (0 decimals),
  `formatPercent` (1), and `formatNumber` (2).
- **Non-goals**: no data editing, new thresholds, new indicators, new
  delinquency/revenue calculations, redesign, exports, or other screens. The
  other six tabs keep their current behavior.

## Capabilities

### New Capabilities

- `home-page`: the Início executive screen — period selection, KPI cards,
  revenue×expense and budget×actual charts, latest-indicator list with status,
  delinquency chart, shortcut navigation, empty states, and readings derived from
  the imported provider data.

### Modified Capabilities

<!-- None. Existing domain, persistence, and app-shell tab contracts are consumed unchanged. -->

## Impact

- New code: `src/containers/home-page/` (screen container and period state),
  `src/blocks/` for the period panel, KPI grid, chart panels, and indicator list,
  a `src/components/` client-only chart canvas, and pure helpers in
  `src/core/domain/` plus a `src/state/app-data/home.ts` selector and
  `src/hooks/home.ts`.
- Modified: `src/containers/app-shell/app-shell.tsx` renders the home container
  for the `home` tab (keeping `PricingPage` and the placeholders for the others)
  and supplies the tab-change callback used by the home shortcuts.
- Dependencies: add `chart.js` 4.4.7 pinned exactly. No other packages, scripts,
  or parsers change.
- Unchanged: import pipeline, persistence envelope/migrations, seed, business
  thresholds, pricing, and the other six screens.
- Privacy: the home screen renders only data already held by the provider; no
  workbook bytes or private fixtures are added or bundled.
