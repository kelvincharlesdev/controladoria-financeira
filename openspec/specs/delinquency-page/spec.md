# delinquency-page Specification

## Purpose
The Inadimplência screen: the `cheques` tab entry point that presents the legacy "Cheques devolvidos" analysis, including period/creditor filters, KPI cards, monthly evolution and trend, managerial insights, creditor concentration and risk ranking, and a recurring-creditor drilldown, replacing the generic placeholder.
## Requirements
### Requirement: Inadimplência screen rendering

The `cheques` tab SHALL render the Inadimplência screen instead of a placeholder.
The screen SHALL show the legacy "Cheques devolvidos" heading and description, the
period and creditor filters, the four KPI cards ("Total depositado", "Total
devolvido", "Taxa de devolução", "Credores reincidentes"), the "Evolução mensal
das devoluções" and "Leitura gerencial" panels, the "Concentração de devoluções"
and "Ranking de risco" panels, and the recurring-creditor dialog entry point.
Every other tab SHALL keep its current page or placeholder.

#### Scenario: Inadimplência tab shows the legacy page
- **WHEN** the user activates the Inadimplência tab
- **THEN** the screen SHALL render the heading "Cheques devolvidos", the filters, the four KPI cards, the monthly evolution chart, the managerial insights, the concentration chart, the ranking table, and the recurring-creditor KPI
- **AND** the screen SHALL NOT render the placeholder text

#### Scenario: Other tabs are unaffected
- **WHEN** the user activates any tab other than Inadimplência
- **THEN** that tab SHALL render its existing page or placeholder and SHALL NOT render the Inadimplência panels

### Requirement: Filter controls and analysis range

The screen SHALL provide "Período inicial", "Período final", "Credor", and "Faixa
de risco" controls. The month selects SHALL list only the months present in the
delinquency data, valued by their `MONTHS` index, and SHALL default to the first
and last available months. The creditor select SHALL offer "Todos os credores"
plus the unique creditor names sorted ascending. The risk select SHALL offer
"Todas", "Até 3%", "Acima de 3% até 5%", and "Acima de 5%", mapped to all, good,
warning, and critical respectively.

The analysis range SHALL be the inclusive `ACTIVE_MONTHS` slice between the
smaller and larger selected indexes, matching the legacy `monthRange()` helper;
reversed selections are accepted and calculated in ascending order. Changing any
filter SHALL recompute the KPIs, monthly chart, trend, insights, concentration,
ranking, and recurring summary without reloading. When no delinquency month
exists, the month selects SHALL contain no options and the screen SHALL show zero
totals and empty states.

#### Scenario: Seed filter options and defaults
- **WHEN** the screen renders with the seed delinquency months Janeiro and Fevereiro
- **THEN** both month selects SHALL contain only Janeiro and Fevereiro
- **AND** the initial period SHALL be Janeiro through Fevereiro
- **AND** the creditor select SHALL start with "Todos os credores" followed by the sorted seed creditor names

#### Scenario: Risk band filters creditors only
- **WHEN** the user selects "Acima de 5%" in the risk select
- **THEN** the concentration, ranking, recurring count, and deteriorating insights SHALL include only creditors whose period rate is greater than 5%
- **AND** the deposited, returned, and return-rate KPIs and the monthly chart SHALL be unchanged

#### Scenario: Creditor filter scopes the analysis
- **WHEN** the user selects a single creditor
- **THEN** the records, monthly chart, totals, insights, concentration, ranking, and recurring summary SHALL include only that creditor

#### Scenario: Reversed period is calculated in ascending order
- **WHEN** the start month index is later than the end month index
- **THEN** the analysis range SHALL span from the smaller to the larger month index inclusive

### Requirement: Delinquency KPI cards

The screen SHALL render four KPI cards. "Total depositado" SHALL sum the deposited
amounts of the in-range records under the current creditor filter and its note
SHALL report the inclusive selected-month count as "N meses analisados". "Total
devolvido" SHALL sum the returned amounts and its note SHALL report the period
return rate as "X% do volume depositado". "Taxa de devolução" SHALL be returned
divided by deposited using a zero-safe division and SHALL use the legacy notes:
"Meta ideal: ≤ 3% · dentro da meta" at 3% or below, "Meta ideal: ≤ 3% · aceitável
até 5%" above 3% up to 5%, and "Acima do limite aceitável de 5%" above 5%.
"Credores reincidentes" SHALL count the risk-filtered creditors with returns in
three or more months and SHALL show the note "Clique para ver os credores e a
análise"; it SHALL be actionable only when the count is greater than zero.

The risk filter SHALL affect only "Credores reincidentes" among the KPIs; the
deposited, returned, and return-rate cards SHALL ignore it. Currency values SHALL
use `formatCurrency` (zero decimals) and rates SHALL use `formatPercent` (one
decimal).

#### Scenario: Seed KPI values
- **WHEN** the screen renders with the seed delinquency data over Janeiro and Fevereiro
- **THEN** "Total depositado" SHALL show R$ 1.800 with the note "2 meses analisados"
- **AND** "Total devolvido" SHALL show R$ 30 with the note "1,7% do volume depositado"
- **AND** "Taxa de devolução" SHALL show 1,7% with the note "Meta ideal: ≤ 3% · dentro da meta"
- **AND** "Credores reincidentes" SHALL show 0 and SHALL NOT be actionable

#### Scenario: Return-rate note thresholds
- **WHEN** the period return rate is above 3% and at most 5%
- **THEN** the return-rate note SHALL be "Meta ideal: ≤ 3% · aceitável até 5%"
- **WHEN** the period return rate is above 5%
- **THEN** the return-rate note SHALL be "Acima do limite aceitável de 5%"

#### Scenario: Recurring KPI is actionable
- **WHEN** at least one risk-filtered creditor has returns in three or more months
- **THEN** the "Credores reincidentes" card SHALL be a button that opens the recurring-creditor dialog

### Requirement: Monthly evolution and trend

The "Evolução mensal das devoluções" panel SHALL render a chart labeled
"Percentual devolvido e valor financeiro por mês" with full month names as labels,
a "Valor devolvido" bar series, and a "Taxa de devolução" line series on a
secondary percentage axis. Bars SHALL use `#2878bd` and the line SHALL use
`#3559a8`, with the legend on top. Each monthly returned value SHALL be null when
the month has no records or zero deposited volume so the bar shows a gap. The line
SHALL plot the monthly rate multiplied by 100, with months without data
contributing 0 through the legacy numeric coercion.

The panel SHALL show a status pill computed from the last two months that have
data. When there is no valid comparison, the pill SHALL be warning-styled and read
"Sem comparação mensal válida". Otherwise the change SHALL be `(current − previous)
/ (previous || 1)`; above 15% SHALL be critical-styled and read "Deterioração de
X", above 0 SHALL be warning-styled and read "Alta de X", and 0 or below SHALL be
good-styled and read "Melhora de |X|", with X formatted by `formatPercent`.

#### Scenario: Seed monthly series
- **WHEN** the seed data renders over Janeiro and Fevereiro
- **THEN** the chart labels SHALL be Janeiro and Fevereiro
- **AND** the returned bars SHALL be 10 and 20
- **AND** the rate line values SHALL be 1 and 2.5

#### Scenario: Seed trend pill
- **WHEN** the seed monthly rates are 1% followed by 2.5%
- **THEN** the trend pill SHALL be critical-styled and read "Deterioração de 150,0%"

#### Scenario: No valid comparison
- **WHEN** fewer than two months have data
- **THEN** the trend pill SHALL be warning-styled and read "Sem comparação mensal válida"

#### Scenario: Months without data are gaps
- **WHEN** a selected month has no records or zero deposited volume
- **THEN** its returned bar SHALL be null and SHALL NOT render as zero

### Requirement: Managerial insights

The "Leitura gerencial" panel SHALL render the legacy insight cards from the
risk-filtered creditors and the valid monthly points, in this order:

1. The valid month with the highest rate, titled "MÊS concentrou o maior risco"
   with the text "A taxa mensal chegou a X, com R$ Y devolvidos."; its level SHALL
   be critical when the rate is above 5%, otherwise warning.
2. The risk-filtered creditor with the highest returned amount, titled "CREDOR
   lidera o impacto financeiro" with the text "R$ Y devolvidos no período,
   equivalentes a X do seu volume."; its level SHALL be critical when the rate is
   above 5%, otherwise warning.
3. When any risk-filtered creditor has a rate above 5%, a critical card titled
   "Concentração em credores críticos" listing the top two such creditors joined
   by " e " with the text "apresentam taxa ponderada superior a 5%."
4. Always, a consolidated card titled "Risco consolidado controlado" when the
   period rate is at most 5% or "Risco consolidado acima do desejável" above 5%,
   with the text "A taxa acumulada é de X. A análise deve priorizar valor devolvido
   e reincidência, não apenas percentual."; its level SHALL be good at 3% or below,
   warning above 3% up to 5%, and critical above 5%.

#### Scenario: Seed insight cards
- **WHEN** the seed data renders
- **THEN** the panel SHALL show "Fevereiro concentrou o maior risco" with "A taxa mensal chegou a 2,5%, com R$ 20 devolvidos."
- **AND** it SHALL show "Credor Sintético B lidera o impacto financeiro" with "R$ 20 devolvidos no período, equivalentes a 2,5% do seu volume."
- **AND** it SHALL show "Risco consolidado controlado" with "A taxa acumulada é de 1,7%. A análise deve priorizar valor devolvido e reincidência, não apenas percentual."

#### Scenario: Critical concentration card
- **WHEN** two risk-filtered creditors have rates above 5%
- **THEN** the panel SHALL show "Concentração em credores críticos" naming both creditors joined by " e "

### Requirement: Creditor concentration and risk ranking

The "Concentração de devoluções" panel SHALL render a horizontal bar chart of the
top seven risk-filtered creditors by returned amount, using per-bar colors for the
risk buckets: `#ff1744` for critical, `#ffff8d` for warning, and `#16856b` for
good. The panel SHALL show the risk legend "Ideal ≤ 3%", "Atenção > 3% até 5%",
and "Crítico > 5%", the legacy subtitle, and the chart SHALL omit its own legend.
The value axis SHALL use compact tick formatting.

The "Ranking de risco" panel SHALL render a table of the top twelve risk-filtered
creditors sorted by rate descending then returned descending, with the columns
"Credor", "Depositado", "Devolvido", "Taxa", and "Risco". Deposited and returned
amounts SHALL use `formatCurrencyDetailed` (two decimals), the rate SHALL use
`formatPercent`, and the risk pill SHALL show the risk label with its bucket
style. When no creditor matches the filters, the table SHALL render a single row
spanning all columns with "Nenhum credor encontrado para os filtros aplicados."

#### Scenario: Seed concentration and ranking
- **WHEN** the seed data renders
- **THEN** the concentration chart SHALL contain the creditors ordered by returned amount, with Credor Sintético B first
- **AND** the ranking SHALL list Credor Sintético B (2,5%) before Credor Sintético A (1,0%)
- **AND** both risk pills SHALL read "Controlado"

#### Scenario: Empty ranking
- **WHEN** no creditor matches the creditor and risk filters
- **THEN** the ranking table SHALL show "Nenhum credor encontrado para os filtros aplicados." spanning all columns
- **AND** the concentration chart SHALL render no bars

### Requirement: Recurring-creditor drilldown

The recurring-creditor dialog SHALL be opened from the "Credores reincidentes" KPI
only when its count is greater than zero. It SHALL show the current range in the
subtitle as "Período: FIRST a LAST. Reincidente = devolução registrada em três ou
mais meses do período." and four summary values: "Reincidentes" (count), "Valor
devolvido" (sum of recurring returned amounts), "Participação" (recurring returned
divided by total returned), and "Taxa média" (the unweighted average of recurring
creditor rates). Amounts SHALL use `formatCurrency` and percentages
`formatPercent`.

The creditor list SHALL contain the risk-filtered recurring creditors sorted by
returned descending then rate descending, each showing the creditor name, returned
amount, rate, months with returns, risk label, and an "Analisar" action. When there
are none, it SHALL show "Nenhum credor reincidente encontrado com os filtros
atuais." Selecting a row with click, Enter, or Space, or activating "Analisar",
SHALL show that creditor's detail. Before a selection, the detail area SHALL show
"Selecione um credor para visualizar a evolução mensal e a leitura gerencial."

The detail SHALL show the creditor name, "Análise individual no período
selecionado.", the risk pill, and the stats "Total depositado", "Total devolvido",
"Taxa de devolução", and "Participação no devolvido". It SHALL show a "Meses com
devolução (N)" chip list in the form "MÊS · R$ VALOR" for months with returned
amounts greater than zero, and a "Leitura gerencial:" note. The note SHALL use
"Risco crítico: a taxa ponderada supera 5%. Recomenda-se revisão de limite,
cobrança e condições de venda." above 5%, "Risco de atenção: a recorrência exige
acompanhamento próximo e avaliação do comportamento de pagamento." above 3%, and
"Recorrente, porém com taxa consolidada controlada. A reincidência deve continuar
sendo monitorada." otherwise, followed by the trend sentence: an increase above
10% uses "O valor devolvido aumentou X entre a primeira e a última ocorrência.",
a decrease below −10% uses "O valor devolvido caiu X entre a primeira e a última
ocorrência.", and otherwise "O valor devolvido permaneceu relativamente estável
entre as ocorrências." The trend SHALL be `(last − first) / |first || 1|` over the
months with returns, or 0 when fewer than two such months exist.

The dialog SHALL close from its close button, a backdrop click, or the Escape key,
and SHALL return focus to the triggering KPI.

#### Scenario: Recurring dialog summary and list
- **WHEN** a creditor has returns in at least three months and the KPI is activated
- **THEN** the dialog SHALL show the range subtitle, the four summary values, and that creditor in the recurring list with its risk label and "Analisar" action

#### Scenario: Empty recurring list
- **WHEN** no creditor has returns in at least three months
- **THEN** the recurring KPI SHALL not open the dialog
- **AND** if the dialog is already open when the filters change to that state, the list SHALL show "Nenhum credor reincidente encontrado com os filtros atuais."

#### Scenario: Creditor detail and interpretation
- **WHEN** the user selects a recurring creditor
- **THEN** the detail SHALL show its totals, rate, participation, months with returns, risk pill, interpretation, and trend sentence

#### Scenario: Dialog dismissal
- **WHEN** the dialog is open and the user presses Escape, clicks the backdrop, or activates the close button
- **THEN** the dialog SHALL close and focus SHALL return to the recurring KPI

### Requirement: Chart rendering and accessibility

Charts SHALL render through the existing client-only `ChartCanvas` component,
which SHALL not execute Chart.js during server or static-markup rendering. Each
canvas SHALL expose an accessible label describing its panel, and the chart
panels SHALL keep their pt-BR titles and subtitles. The screen SHALL remain
renderable with `renderToStaticMarkup` without a DOM.

`ChartCanvas` SHALL gain additive support for horizontal bar orientation, legend
visibility, per-bar color arrays, and maximum bar thickness without changing the
existing vertical bar, line, dual-axis, compact-tick, and percentage-tick
behavior used by Início.

#### Scenario: Static render does not load Chart.js
- **WHEN** the Inadimplência screen is rendered with `renderToStaticMarkup`
- **THEN** it SHALL produce canvas markup with accessible labels without throwing or requiring a DOM

#### Scenario: Chart initialization on the client
- **WHEN** the Inadimplência screen mounts in the browser
- **THEN** the monthly chart SHALL draw the returned bars and rate line, and the concentration chart SHALL draw horizontal risk-colored bars

#### Scenario: Existing charts are preserved
- **WHEN** the Início screen renders with the extended `ChartCanvas`
- **THEN** its vertical bar and dual-axis charts SHALL keep their existing series, colors, axes, and legends

### Requirement: Data source, boundaries, and formatting

The Inadimplência screen SHALL read data through provider hooks and SHALL recompute
when provider data changes, including after a successful import. Containers,
blocks, and components SHALL NOT read `localStorage` or import `src/core/domain`
or `src/core/import` directly; they SHALL use hooks and existing `src/core/format`
helpers. The screen SHALL NOT display fabricated figures; empty or missing values
SHALL follow the legacy zero-safe and empty-state behavior.

#### Scenario: Import refreshes Inadimplência
- **WHEN** a successful import replaces the provider data while Inadimplência is open
- **THEN** the filter options, KPIs, monthly chart, insights, concentration, ranking, and recurring summary SHALL reflect the new data

#### Scenario: Data is read through hooks
- **WHEN** the Inadimplência container, blocks, and chart component are linted
- **THEN** no boundary violation SHALL be reported and no direct `localStorage` access SHALL be present

#### Scenario: Formatting parity
- **WHEN** monetary and percentage values are rendered
- **THEN** KPI and insight currency SHALL use zero decimals, ranking currency SHALL use two decimals, and percentages SHALL use one decimal
