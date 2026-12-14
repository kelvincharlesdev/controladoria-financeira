## 1. Shared chart primitive

- [x] 1.1 Add `fill?: boolean` and `background?: string` to `ChartSeries` in `src/components/chart-canvas/chart-canvas.tsx`, defaulting `fill` to `false` and using `background` as the `backgroundColor` override so existing charts are unchanged.
- [x] 1.2 Add `"currency"` to `ChartAxisFormat` and format its ticks and tooltip with `formatCurrency` (zero decimals) in both `buildOptions` paths.
- [x] 1.3 Extend `src/components/chart-canvas/chart-canvas.spec.tsx` to assert the `currency` tick/tooltip formatting, line `fill`, and `background` override while keeping the existing assertions green.

## 2. State selector and hook

- [x] 2.1 Add `src/state/app-data/debt.ts` with the tone, KPI, monthly-row, health, new-debt, analysis, projection, and view model interfaces plus `buildDebtView(data)`.
- [x] 2.2 Implement `referenceMonthIndex(baseCutoffDate)` (cutoff month is partial; invalid/missing cutoff => 12) and build the movement rows with `buildManagerialMonthlySeries` filtered to revenue, debt service, or expense movement.
- [x] 2.3 Implement the period pill, health subtitle, four consolidated KPI cards (values, notes, accent tones), and the health/ target/new-debt models using `evaluateDebtHealth` and the legacy copy, including the weak-month sentence and averages line.
- [x] 2.4 Implement the monthly evolution rows with the `(parcial)` label, `formatCurrency`/`formatPercent`/`{number}x` values, "—" for missing ratios, and the legacy pressure/coverage threshold tones.
- [x] 2.5 Implement the legacy method note string exactly as rendered by the legacy `renderDebtAnalysis()`.
- [x] 2.6 Implement the projection model from `data.debtProjection` (or `null`): month labels, five KPI cards, institution totals/last-positive month, annual grouping, detail rows, and chart numeric series (institution totals sorted descending).
- [x] 2.7 Add `src/state/app-data/debt.spec.ts` over the seed and a richer synthetic dataset covering cutoff cases, KPI values/notes/tones, health/new-debt eligibility, weak months, table partial label/tones, projection KPIs/labels/tables/charts, and the absent-projection case.
- [x] 2.8 Add `src/hooks/debt.ts` exporting `useDebtView()` reading `useAppData()`; export it from the hooks and state barrels.

## 3. Projection chart models

- [x] 3.1 Add `debtCommitmentChart(model)` beside the projection charts block with the red `#ff1744` line, translucent `background` fill, `fill: true`, a `currency` axis, and an accessible label.
- [x] 3.2 Add `debtInstitutionChart(model)` with the horizontal yellow bars (`background "#ffff8d"`, color `#d6c900`), sorted institution totals, a `currency` axis, and an accessible label.
- [x] 3.3 Add chart-model specs asserting labels, series values/colors/fill/background, axes format, sorting, and accessible labels.

## 4. Analysis blocks

- [x] 4.1 Add `src/blocks/debt-analysis-kpis/` rendering the four consolidated KPI cards with their accent colors and notes.
- [x] 4.2 Add `src/blocks/debt-health-card/` rendering the subtitle, tone-driven border/headline, explanatory copy, and averages line.
- [x] 4.3 Add `src/blocks/debt-target-card/` rendering the two target references and the preliminary-limits note.
- [x] 4.4 Add `src/blocks/debt-new-debt-card/` rendering the eligibility headline/copy and the "Condição para contratar" guidance.
- [x] 4.5 Add `src/blocks/debt-monthly-table/` rendering the six-column evolution table, partial-month rows, threshold colors, and the estimated-generation footnote.
- [x] 4.6 Add `src/blocks/debt-method-note/` rendering the "Como interpretar" note.
- [x] 4.7 Add `renderToStaticMarkup` specs for the KPI cards, health/target/new-debt panels, monthly table, and method note.

## 5. Projection blocks

- [x] 5.1 Add `src/blocks/debt-projection-kpis/` rendering the five projection KPI cards, or the empty-state note when no projection exists.
- [x] 5.2 Add `src/blocks/debt-projection-charts/` rendering the monthly line chart, the institution bar chart, and their chart models.
- [x] 5.3 Add `src/blocks/debt-annual-summary/`, `src/blocks/debt-institution-exposure/`, and `src/blocks/debt-detail-flow/` rendering the three projection tables with dynamic institutions.
- [x] 5.4 Add `renderToStaticMarkup` specs for the projection KPIs/empty state, charts panel, annual summary, institution exposure, and detail flow.

## 6. Container and shell wiring

- [x] 6.1 Add `src/containers/debt-page/` (`"use client"`) composing the heading + period pill, analysis blocks, method note, and projection blocks from `useDebtView()`.
- [x] 6.2 Add a `DebtPage` render spec inside `AppProvider` asserting the legacy headings, seed analysis output, projection output, and the absence of placeholder text.
- [x] 6.3 Update `src/containers/app-shell/app-shell.tsx` to render `DebtPage` for the `endividamento` tab and remove the now-dead placeholder branch (all seven tabs are implemented).
- [x] 6.4 Add/adjust `AppShell` specs to confirm the Endividamento tab renders the screen and that no tab falls back to placeholder text.

## 7. Verification

- [x] 7.1 Run `pnpm typecheck` and fix any type errors.
- [x] 7.2 Run `pnpm lint` and resolve any boundary, unused, or jsx-a11y findings.
- [x] 7.3 Run `pnpm test` and confirm all state, chart, block, container, and shell specs pass.
- [x] 7.4 Run `pnpm build` and confirm the static export succeeds.
- [x] 7.5 Perform the manual parity checklist against the legacy page: KPI cards, health/target/new-debt copy, table colors and partial label, both projection charts, the three projection tables, and 5- and 6-institution fixtures.
- [x] 7.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
