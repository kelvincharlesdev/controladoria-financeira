# revenue-expenses-page Specification

## Purpose
The Faturamento x Despesas screen: the `despesas` tab entry point comparing revenue, managerial expenses, channels, cost diagnostics, and the deterministic revenue projection, replacing the generic placeholder.

## Requirements
### Requirement: Faturamento x Despesas screen rendering

The `despesas` tab SHALL render the Faturamento x Despesas screen instead of a
placeholder. The screen SHALL show the legacy heading "Faturamento X Despesas" and
description, the period and Grupo Omie filters, the four executive KPI cards
("Faturamento acumulado", "Despesa realizada", "Resultado operacional gerencial",
"Eficiência"), the "Faturamento X Despesas" comparison panel, the "Desempenho dos
canais" panel, the "Evolução das despesas" and "Diagnóstico de custos" panels, and
the "Projeção de faturamento — histórico e realizado" panel. Every other tab SHALL
keep its current page or placeholder.

The screen SHALL NOT render elements that are absent from the legacy DOM: it SHALL
NOT add a separate revenue-channel chart canvas or an expense-group ranking table.

#### Scenario: Despesas tab shows the legacy page

- **WHEN** the user activates the Faturamento x Despesas tab
- **THEN** the screen SHALL render the heading "Faturamento X Despesas", the filters, the four executive KPI cards, the comparison panel with its chart, table, and highlight cards, the channel table, the expense trend chart, the cost diagnostics, and the revenue projection
- **AND** the screen SHALL NOT render the placeholder text

#### Scenario: Other tabs are unaffected

- **WHEN** the user activates any tab other than Faturamento x Despesas
- **THEN** that tab SHALL render its existing page or placeholder and SHALL NOT render the Faturamento x Despesas panels

### Requirement: Filter controls and analysis range

The screen SHALL provide "Período inicial", "Período final", and "Grupo Omie"
controls. The month selects SHALL list the active months valued by their position in the
active-month list (matching the legacy `populateMonthSelect()` values) and SHALL
default to the first and last active months. The Grupo Omie select
SHALL offer "Todos os grupos" plus the unique `dre` values found in the managerial
expense groups, sorted ascending, and SHALL default to all groups.

The analysis range SHALL be the inclusive active-month slice between the smaller
and larger selected indexes, matching the legacy `monthRange()` helper; reversed
selections are accepted and calculated in ascending order. Changing any filter
SHALL recompute every KPI, chart, table, and insight without reloading. When there
are no active months, the month selects SHALL contain no options and the screen
SHALL show zero totals and the legacy empty states.

The DRE filter SHALL scope the managerial expense groups by exact `dre` match and
SHALL keep excluding financing cash movements
(`Empréstimos Bancários Rotativo`, `Pagamento de Empréstimos`,
`Estorno de Antecipação de Títulos`) from every expense total on the page except the revenue equilibrium projection,
which is global by design. Revenue and revenue targets SHALL NOT be affected by
the DRE filter.

#### Scenario: Seed filter options and defaults

- **WHEN** the screen renders with the seed active months Janeiro through Junho and the four seed expense DRE groups
- **THEN** both month selects SHALL contain Janeiro through Junho and default to Janeiro and Junho
- **AND** the Grupo Omie select SHALL start with "Todos os grupos" followed by the sorted seed DRE groups

#### Scenario: DRE filter scopes expenses only

- **WHEN** the user selects one Grupo Omie
- **THEN** every expense KPI, expense chart, comparison row expense, cost diagnostic, and channel-unrelated expense value SHALL include only expense groups whose `dre` equals that value
- **AND** the revenue KPIs, revenue chart series, channel table, and revenue targets SHALL be unchanged

#### Scenario: Reversed period is calculated in ascending order

- **WHEN** the start month index is later than the end month index
- **THEN** the analysis range SHALL span from the smaller to the larger active-month index inclusive

#### Scenario: Financing movements are excluded

- **WHEN** a selected period contains a financing cash movement category
- **THEN** its value SHALL NOT contribute to any expense KPI, expense chart, comparison expense, or cost diagnostic

### Requirement: Executive KPI cards

The screen SHALL render four KPI cards. "Faturamento acumulado" SHALL sum revenue
only for months with positive revenue ("comparable" months) and display
"Aguardando" when that sum is not positive. "Despesa realizada" SHALL sum the
filtered managerial expenses over the entire selected range, including months
without revenue. "Resultado operacional gerencial" SHALL equal comparable revenue
minus the full period expense and display "Aguardando" when comparable revenue is
not positive. "Eficiência" SHALL equal the result divided by comparable revenue
only when that revenue is positive, otherwise display "Aguardando".

The revenue note SHALL report the comparable base as "N meses selecionados" when
every selected month has revenue, or "Base comparável até MONTH; months aguardando
faturamento" listing the months without revenue. The expense note SHALL report
"N meses selecionados", or state that expenses of months without revenue are
included when any exist. The result note SHALL state whether revenue is above or
below expenses (or that expenses remain visible without revenue). The efficiency
note SHALL describe the share of revenue that remains after expenses. Each note
SHALL append the legacy partial-month suffix " · MONTH parcial até DD/MM" when the
`dataQuality.baseCutoffDate` falls inside a selected month before its last day.
Currency SHALL use `formatCurrency` (zero decimals) and efficiency SHALL use
`formatPercent` (one decimal).

#### Scenario: Seed executive KPI values

- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** "Faturamento acumulado" SHALL show R$ 75.000, "Despesa realizada" R$ 39.600, "Resultado operacional gerencial" R$ 35.400, and "Eficiência" 47,2%

#### Scenario: No revenue in range

- **WHEN** no selected month has positive revenue
- **THEN** "Faturamento acumulado", "Resultado operacional gerencial", and "Eficiência" SHALL show "Aguardando"
- **AND** "Despesa realizada" SHALL still show the full period expense

#### Scenario: Expenses include months awaiting revenue

- **WHEN** a selected month has expenses but no revenue
- **THEN** the expense KPI SHALL include that month's expenses and its note SHALL explain that months without revenue are included
- **AND** the revenue KPI note SHALL list that month as awaiting revenue

### Requirement: Revenue versus expense comparison panel

The "Faturamento X Despesas" panel SHALL show the legacy subtitle, the efficiency
definition note, the expense-rule note, a status pill, four highlight cards, the
comparison chart, insights, and a monthly table.

The comparison SHALL evaluate each selected month with revenue > 0 as comparable,
using the legacy formulas: `expense / revenue` for the expense ratio,
`1 − ratio` for operational efficiency, month-over-month revenue growth only when
the current month has revenue and the previous month had positive revenue, and
month-over-month expense growth only when the previous month had positive expense.
Growth values SHALL be null when their guard fails.

The four highlight cards SHALL show, in order: "Resultado do último mês" (the last
comparable month's revenue minus expense, with the partial label and a positive /
negative note), "Maior concentração de despesa" (the top category's share of total
period expense, with the category name and total), "Evolução das despesas" (the
last row's month-over-month expense change as "Redução de X" / "Alta de X" with
`MONTH vs. MONTH`), and "Eficiência · evolução" (the last comparable month's
efficiency with the improvement/decline in percentage points versus the previous
comparable month). Currency SHALL use `formatCurrency` and percentages
`formatPercent`; the efficiency delta SHALL use one decimal and comma, matching the
legacy text.

The status pill SHALL show "Aguardando faturamento de MONTH" when the last month
has no revenue, the partial label when the last month is partial, and otherwise a
classification from accumulated and latest efficiency: "Acumulado negativo · último
mês positivo" (warning), "Acumulado positivo · último mês negativo" (critical),
"Acumulado negativo" (critical), "Eficiência acumulada baixa" (warning, below 15%),
"Eficiência acumulada positiva" (good), or "Aguardando base comparável" when
either efficiency is unavailable.

#### Scenario: Seed highlight cards

- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** "Resultado do último mês" SHALL show R$ 8.300 from Junho with a positive note
- **AND** "Maior concentração de despesa" SHALL show 76,1% for "Salários"
- **AND** "Evolução das despesas" SHALL show "Alta de 0,6%" with "Junho vs. Maio"
- **AND** "Eficiência · evolução" SHALL show 55,3% with "Melhora de 2,9 p.p. vs. Maio"

#### Scenario: Seed status pill

- **WHEN** accumulated efficiency is 47,2% and the latest month efficiency is positive
- **THEN** the pill SHALL be good-styled and read "Eficiência acumulada positiva"

#### Scenario: Last month awaiting revenue

- **WHEN** the last selected month has no positive revenue
- **THEN** the pill SHALL be warning-styled and read "Aguardando faturamento de MONTH"

### Requirement: Comparison insights and monthly table

The comparison panel SHALL render insight cards in the legacy order: accumulated
efficiency (good at 15% or above, warning from 0% up to 15%, critical below 0%,
with the surplus or shortfall wording), the latest comparable month's result
(good when non-negative, otherwise critical), the lowest-efficiency comparable
month when it is not the latest comparable month (critical below 0%, otherwise
warning), accumulated revenue versus target when targets exist and the gap is
nonzero (good when at or above target, otherwise warning), and a warning listing
months whose revenue has not been informed when any exist.

The monthly table SHALL have the columns "Mês", "Faturamento", "Despesas",
"Despesas sobre faturamento", "Faturamento vs mês anterior", "Despesas vs mês
anterior", and "Eficiência operacional". Month labels SHALL use the partial-month
label. Faturamento and Despesas SHALL use `formatCurrencyDetailed` (two decimals).
A month without revenue SHALL show "Aguardando" as its revenue and
"Aguardando faturamento" in the growth and efficiency cells; a missing comparison
SHALL show "—". Rates SHALL use `formatPercent` (one decimal). The panel SHALL show
"Não há dados no período selecionado." when the range is empty.

#### Scenario: Seed comparison insights

- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** the panel SHALL show "Eficiência acumulada de 47,2%", "Junho: resultado mensal positivo", "Janeiro teve a menor eficiência do período", and "Faturamento acumulado acima da meta"

#### Scenario: Monthly table rows

- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** the Janeiro row SHALL show "R$ 10.000,00" revenue, "R$ 6.500,00" expenses, and 65,0% expenses over revenue
- **AND** month-over-month cells for Janeiro SHALL show "—"
- **AND** the Junho row SHALL show 55,3% operational efficiency

#### Scenario: Month awaiting revenue in the table

- **WHEN** a selected month has no positive revenue
- **THEN** its revenue cell SHALL show "Aguardando" and its growth and efficiency cells SHALL show "Aguardando faturamento"

### Requirement: Revenue channels

The "Desempenho dos canais" panel SHALL render the legacy subtitle and a table of
channels aggregated over the selected range, sorted by revenue descending. When
targets exist, the columns SHALL be "Canal", "Faturamento", "Participação",
"Meta", "Atingimento", and "Diferença"; without targets they SHALL be "Canal",
"Faturamento", and "Participação". Participação SHALL be the channel revenue over
the summed channel revenue (zero-safe). Faturamento, Meta, and Diferença SHALL use
`formatCurrencyDetailed`, and Participação and Atingimento SHALL use
`formatPercent`. A channel with no target SHALL show "—" for Meta and Atingimento.
When no channel has movement, the table SHALL render the legacy spanning empty row
"Faturamento por canal ainda não informado para o período selecionado.".

#### Scenario: Seed channel row

- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** the table SHALL have six columns and show "Canal Sintético" with R$ 75.000,00, 100,0% participação, R$ 61.500,00 meta, 122,0% atingimento, and R$ 13.500,00 diferença

#### Scenario: No targets hides target columns

- **WHEN** the revenue data has no targets
- **THEN** the table SHALL show only the three channel columns and SHALL NOT render Meta, Atingimento, or Diferença

#### Scenario: Empty channels

- **WHEN** no channel has revenue or target movement in the range
- **THEN** the table SHALL show "Faturamento por canal ainda não informado para o período selecionado." spanning all columns

### Requirement: Expense evolution chart

The "Evolução das despesas" panel SHALL render a chart labeled with the legacy
subtitle "Total mensal e média móvel dos últimos três meses." containing a
"Despesa realizada" bar series from the monthly filtered managerial expenses and a
"Média móvel 3 meses" line series. The moving average SHALL be the mean of the
current and up to two preceding values within the range. Bars SHALL use `#2878bd`
and the line `#25a6c4`; the value axis SHALL use compact currency ticks; labels
SHALL be full month names.

#### Scenario: Seed expense series

- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** the bar series SHALL be 6.500, 6.540, 6.580, 6.620, 6.660, 6.700
- **AND** the moving-average series SHALL be 6.500, 6.520, 6.540, 6.580, 6.620, 6.660

#### Scenario: Expenses exclude financing movements

- **WHEN** a selected month contains a financing cash movement category
- **THEN** that value SHALL be absent from the bar and moving-average series

### Requirement: Cost diagnostics insights

The "Diagnóstico de custos" panel SHALL render the legacy insight cards in this
order: the last-month variation (critical above 8%, warning above 0%, otherwise
good, titled "Último mês pressionou o fechamento" when positive or "Último mês
apresentou alívio" otherwise, appending "(mês em andamento; leitura parcial)" when
the range ends at the cutoff month), the first-half-versus-second-half linear trend
(warning above 5%, otherwise good), the concentration of the three largest
categories (warning above 55%, otherwise good), and the most volatile category by
`(max − mean) / mean` (critical above 50%, otherwise warning, when any category
exists). Percentages SHALL use `formatPercent` and currency `formatCurrency`.
When there are no categories or months, the panel SHALL render its available badges
without inventing figures.

#### Scenario: Seed cost diagnostics

- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** the panel SHALL show "Último mês pressionou o fechamento" with 0,6%, "Tendência geral sem aceleração relevante" with 1,8%, "Concentração das três maiores categorias" listing Salários, Aluguel, Juros sobre Empréstimos with 96,6%, and "Veículos apresenta volatilidade" with 11,1%

#### Scenario: Partial-month wording

- **WHEN** the selected range ends at the month of `dataQuality.baseCutoffDate`
- **THEN** the last-month insight text SHALL append "(mês em andamento; leitura parcial)"

### Requirement: Revenue equilibrium projection

The "Projeção de faturamento — histórico e realizado" panel SHALL project the
effective current month, derived from the month of `dataQuality.baseCutoffDate`
(falling back to the last month with revenue or expense when no cutoff exists), so
the result is deterministic with the imported base rather than the system clock.
It SHALL compute, for all twelve months, revenue, managerial expense, revenue
target, and budgeted expense. The projection SHALL use all managerial expense
groups regardless of the Grupo Omie filter, matching the legacy screen, while the
comparison, trend, and diagnostics blocks honor the selected group.

For the current month it SHALL derive the day cutoff from the cutoff date, the
elapsed and remaining days, the historical base as 40% of the closed-month average
plus 60% of the last-three closed-month average, the observed pace, and the
closing forecast that blends the observed run rate with the historical base (using
the base alone when the month has no revenue, and the larger of the realized value
and the blended projection). It SHALL show four summary cards: "Faturamento
realizado — MONTH", "Projeção de fechamento", "Meta orçamentária — MONTH", and
"Diferença para a meta".

For each later month it SHALL show a card with the required revenue to reach zero
operational result by December (distributing and recalculating the remaining
deficit month by month), the historical projection, the revenue target, the
expense budget, and the comparisons against target and equilibrium. It SHALL render
an insights section with the projection reading, the amount needed to break even by
December, and the methodology premises, and a day-of-month chart with the expected
budget curve, the interpolated realized curve, the historical-plus-trend forecast
curve, and the break-even required curve.

Currency SHALL use `formatCurrency` in cards and insights; the chart SHALL use
compact currency ticks and two-decimal tooltips.

#### Scenario: Current month summary and future cards

- **WHEN** the effective current month is the first active month of a dataset with later months
- **THEN** the panel SHALL show the four current-month summary cards and one monthly break-even card for each later month
- **AND** the historical projection SHALL be reused for later months when no closed-month history exists

#### Scenario: No later months

- **WHEN** the effective current month is December
- **THEN** the panel SHALL show the legacy "Sem meses futuros" card

#### Scenario: Equilibrium chart series

- **WHEN** the panel renders
- **THEN** the chart SHALL contain the expected budget, realized interpolation, forecast, and required break-even line series with the legacy colors and dashed forecast/required styling

### Requirement: Chart rendering and accessibility

Charts SHALL render through the existing client-only `ChartCanvas` component,
which SHALL not execute Chart.js during server or static-markup rendering. Each
canvas SHALL expose an accessible label describing its panel, and the chart panels
SHALL keep their pt-BR titles and subtitles. The screen SHALL remain renderable
with `renderToStaticMarkup` without a DOM.

`ChartCanvas` SHALL gain additive optional support for dashed line series without
changing the existing vertical bar, line, dual-axis, horizontal bar, compact-tick,
percentage-tick, legend, per-bar color, and bar-thickness behavior used by Início
and Inadimplência.

#### Scenario: Static render does not load Chart.js

- **WHEN** the Faturamento x Despesas screen is rendered with `renderToStaticMarkup`
- **THEN** it SHALL produce canvas markup with accessible labels without throwing or requiring a DOM

#### Scenario: Chart initialization on the client

- **WHEN** the screen mounts in the browser
- **THEN** the comparison, expense trend, and equilibrium charts SHALL draw their configured series

#### Scenario: Existing charts are preserved

- **WHEN** the Início and Inadimplência screens render with the extended `ChartCanvas`
- **THEN** their existing series, colors, axes, legends, and horizontal bars SHALL be unchanged

### Requirement: Data source, boundaries, and formatting

The Faturamento x Despesas screen SHALL read data through provider hooks and SHALL
recompute when provider data changes, including after a successful import.
Containers, blocks, and components SHALL NOT read `localStorage` or import
`src/core/domain` or `src/core/import` directly; they SHALL use hooks and existing
`src/core/format` helpers. The screen SHALL NOT display fabricated figures; empty
or missing values SHALL follow the legacy zero-safe and empty-state behavior.

#### Scenario: Import refreshes the screen

- **WHEN** a successful import replaces the provider data while the screen is open
- **THEN** the filter options, KPIs, comparison, table, channels, expense charts, diagnostics, and projection SHALL reflect the new data

#### Scenario: Data is read through hooks

- **WHEN** the container, blocks, and chart component are linted
- **THEN** no boundary violation SHALL be reported and no direct `localStorage` access SHALL be present

#### Scenario: Formatting parity

- **WHEN** monetary and percentage values are rendered
- **THEN** KPI/insight currency SHALL use zero decimals, comparison and channel currency SHALL use two decimals, and percentages SHALL use one decimal
