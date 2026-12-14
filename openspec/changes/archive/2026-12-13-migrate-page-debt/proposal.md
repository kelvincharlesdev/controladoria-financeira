## Why

The shell, the pure domain, the parsers, and six of the seven screens have landed,
but the Endividamento (`endividamento`) tab still renders the generic placeholder.
This screen is the roadmap's debt view: it turns the imported expense/revenue base
into consolidated pressure and coverage readings with a health verdict, and the
imported `Gestão de Endividamento` sheet into a forward installment projection with
per-institution exposure. The migration cannot be called complete while this
mandatory screen is missing.

## What Changes

- Add the Gestão do Endividamento screen for the `endividamento` tab, replacing its
  placeholder with the legacy page's two halves:
  - **Análise de endividamento** — page heading with the period status pill, four
    consolidated KPI cards, the "É saudável pagar esse valor?", "Qual é a nossa
    meta?", and "Podemos pegar mais empréstimos?" panels, the "Evolução mensal ·
    conforme a base" table (with the partial-month label), and the "Como
    interpretar" method note.
  - **Projeção de parcelas contratadas** — five projection KPI cards, the monthly
    commitment line chart, the per-institution exposure bar chart, the annual
    summary table, the institution exposure table, and the detailed monthly flow
    table.
- Bridge the existing pure debt helpers (`buildManagerialMonthlySeries`,
  `evaluateDebtHealth`) and the provider's `debtProjection` through a state selector
  and hook, adding only the missing page derivations: the consolidated KPI/health/
  target/new-debt/table models and the projection KPI/chart/table models.
- Decide closed versus partial months deterministically from the imported
  `dataQuality.baseCutoffDate` (the as-of date already used by other selectors)
  instead of the legacy live `new Date().getMonth()`, preserving the legacy
  "closed months" consolidation and `(parcial)` row label while staying reproducible.
- Render both projection charts through the existing client-only `ChartCanvas`,
  adding only additive chart options it lacks: a line `fill`/translucent
  `background`, an optional bar `background`, and a `currency` axis format so the
  projection axes and tooltips match the legacy zero-decimal currency formatting.
- Preserve legacy pt-BR labels, the health/verdict copy, the weak-month sentence,
  the threshold colors, the method note, the projection KPI labels/detail lines, the
  currency formatting, empty/absent-data handling, and the `value || 0` and
  safe-division semantics.
- **Non-goals**: no data editing, new debt formulas or threshold changes, redesign,
  exports, changes to the import/parsing pipeline, persistence, seed, or the other
  six screens. Do not reintroduce the legacy global mutable chart registry, the
  hardcoded projection period subtitle as derived data, or direct DOM manipulation.

## Capabilities

### New Capabilities

- `debt-page`: the Gestão do Endividamento screen — the consolidated analysis
  (period pill, KPI cards, health/target/new-debt panels, monthly evolution table,
  method note) and the installment projection (KPI cards, monthly and per-institution
  charts, annual summary, institution exposure, detailed monthly flow), with readings
  derived from the imported provider data and dynamic institution counts.

### Modified Capabilities

<!-- None. The domain debt/health rules, parsing, persistence, chart behavior, and the
other page specs are consumed unchanged; the ChartCanvas additions are additive and
default to the current behavior. -->

## Impact

- New code: `src/containers/debt-page/` (screen container and page composition),
  `src/blocks/` for the analysis KPIs, health card, target card, new-debt card,
  monthly table, and method note plus the projection KPIs, projection charts, annual
  summary, institution exposure, and detail flow tables, `src/state/app-data/debt.ts`
  with a spec, `src/hooks/debt.ts`, and chart models beside the projection blocks.
- Modified: `src/components/chart-canvas/` for the additive `fill`, translucent
  `background`, bar `background`, and `currency` axis format options with specs;
  `src/containers/app-shell/app-shell.tsx` renders the new container for the
  `endividamento` tab while keeping the remaining placeholder; `src/hooks/index.ts`
  and `src/state/app-data` barrels export the new selector and hook.
- Dependencies: none added. Chart.js 4.4.7 is already pinned.
- Unchanged: import pipeline, persistence envelope/migrations, seed, business
  thresholds, pricing, Início, Inadimplência, Faturamento×Despesas,
  Orçamento×Realizado, Indicadores, and Precificação.
- Privacy: the screen renders only data already held by the provider; no workbook
  bytes or private fixtures are added or bundled.
