# budget-page Specification

## Purpose
The Orçamento x Realizado screen: the `orcamento` tab entry point that presents the legacy "Orçamento x realizado" analysis, including period and Grupo Omie filters, accumulation KPIs, the open-month projection panel, the monthly budget-vs-actual trend, deviation insights, the action plan, and the execution table with group drilldown, replacing the placeholder.
## Requirements
### Requirement: Orçamento x Realizado screen replaces the placeholder

The app SHALL render the Orçamento x Realizado screen for the `orcamento` tab,
replacing the placeholder, with the legacy heading "Orçamento x realizado" and its
description, and SHALL keep every other tab's rendering unchanged.

#### Scenario: Selecting the orçamento tab
- **WHEN** the user selects the "Orçamento x Realizado" tab
- **THEN** the screen shows the "Orçamento x realizado" heading, the three filters, the accumulation KPI grid, the trend panel, the deviation-insight panel, the action-plan panel, and the execution table
- **AND** no placeholder text for the orçamento tab is rendered

#### Scenario: Other tabs are unaffected
- **WHEN** the user selects another tab
- **THEN** that tab's existing screen or placeholder renders as before

### Requirement: Filters scope the analysis by active months and budget Grupo Omie

The screen SHALL provide "Período inicial" and "Período final" selects over the
active months and a "Grupo Omie" select whose options SHALL be the unique `dre`
values from the budget groups sorted ascending, prefixed by "Todos os grupos". The
period SHALL default to the first and last active month positions, and a reversed
selection SHALL be normalized to an ascending range for analysis. A selected Grupo
Omie no longer present after a new import SHALL fall back to all groups.

#### Scenario: Default filters
- **WHEN** the screen first renders with the imported data
- **THEN** the period selects start at the first active month and end at the last active month
- **AND** the Grupo Omie select starts on "Todos os grupos"

#### Scenario: Grupo Omie options come from budget groups
- **WHEN** the budget groups contain a Distribution group with no matching expense group
- **THEN** that group appears in the Grupo Omie options
- **AND** the options are sorted ascending

#### Scenario: Reversed period selection
- **WHEN** the user selects a final month earlier than the initial month
- **THEN** the analysis uses the ascending range between the two months
- **AND** the select values keep the user's raw choices

#### Scenario: Missing selection after import
- **WHEN** the previously selected Grupo Omie is no longer present in the imported budget groups
- **THEN** the analysis falls back to all groups

### Requirement: Accumulation KPIs reproduce the legacy formulas and notes

The screen SHALL compute accumulated budget, actual, deviation, execution, and the
latest-month deviation from the filtered budget groups over the selected range, and
SHALL render four KPI cards with the legacy labels, notes, and accent/status colors.

#### Scenario: Multiple months selected
- **WHEN** the selected range spans more than one active month
- **THEN** the first KPI is labeled "Orçamento acumulado" and its note reports the number of analyzed months
- **AND** the second KPI shows the accumulated actual with the execution percentage
- **AND** the third KPI shows the signed accumulated deviation with "Acima do orçamento" or "Abaixo do orçamento"
- **AND** the fourth KPI is labeled "Estouro do último mês" or "Folga do último mês" from the latest deviation

#### Scenario: Single month selected
- **WHEN** the selected range spans exactly one active month
- **THEN** the first KPI is labeled "Orçamento do mês" with the note "1 mês analisado"

#### Scenario: Financing movements excluded from actual
- **WHEN** a budget group contains financing cash-movement categories in the expense data
- **THEN** the accumulated actual excludes those categories
- **AND** the accumulated budget keeps the sheet value exactly

### Requirement: Open-month projection panel is conditional

The screen SHALL render the "Projeção linear do mês em andamento" panel only when
the selected range is a single month matching the current open month derived from
`dataQuality.baseCutoffDate` and that month's budget is greater than zero. The panel
SHALL show the legacy subtitle, four projection KPIs, the cumulative curve chart, the
projection insight, and the per-group curve risks.

#### Scenario: Selected month is the current open month
- **WHEN** the selected range is the single cutoff month and its budget is positive
- **THEN** the projection panel is visible
- **AND** the subtitle starts with "{Mês}/2026 · curva gerencial até {data de corte}"
- **AND** the four KPIs are "Consumo do orçamento", "Posição na curva", "Projeção de fechamento", and "Limite diário restante"

#### Scenario: Selected month is not the current open month
- **WHEN** the selected range is not the single cutoff month
- **THEN** the projection panel is not rendered

#### Scenario: Selected month has no budget
- **WHEN** the single selected month has a budget of zero
- **THEN** the projection panel is not rendered

#### Scenario: Observed pace projection
- **WHEN** the open month has actual expenses and the cutoff day is resolved
- **THEN** the projection is the observed daily pace multiplied by the days in the month
- **AND** the projection basis reads "ritmo observado até {data de corte}"
- **AND** the curve chart shows the expected, actual-to-cutoff, and dashed projected trend lines

#### Scenario: Historical fallback projection
- **WHEN** the open month has no actual expenses but earlier closed months have expenses
- **THEN** the projection is the average of the closed months with movement
- **AND** the projection basis reads "média de {N} mês(es) fechado(s)"

#### Scenario: No history available
- **WHEN** the open month has no actual expenses and no earlier closed month has expenses
- **THEN** the projection KPI shows "Aguardando histórico"
- **AND** the projection insight level is warning with the awaiting-history wording

#### Scenario: Curve group risks
- **WHEN** one or more groups project a positive gap
- **THEN** up to four groups are listed by projected gap descending
- **AND** each card reports the projection, the amount above budget, the consumed percentage, and the elapsed-month percentage
- **AND** a card is critical when the projected gap exceeds 15% of its budget

#### Scenario: No curve group risks
- **WHEN** no group projects a positive gap
- **THEN** the curve-group area shows "Nenhum grupo projeta estouro"

### Requirement: Monthly budget-vs-actual chart reproduces the legacy trend

The screen SHALL render the "Orçamento e realizado por mês" panel with a bar chart
of the monthly budget and actual series over the selected range, using the legacy
colors and compact value ticks, with an accessible label.

#### Scenario: Trend chart series
- **WHEN** the trend chart renders
- **THEN** it shows one budget bar series and one actual bar series aligned to the selected month labels
- **AND** the budget series uses the pale-blue fill with the blue border and the actual series uses the teal fill
- **AND** the chart is rendered through the client-only chart component

### Requirement: Deviation insights reproduce the legacy order and thresholds

The screen SHALL render the "Análise dos desvios" insight cards in legacy order:
the accumulated-execution reading, the greatest-pressure group, the latest-month
overrun reading (when present), and the financial-comparable reading (when a
financial group exists). Insight levels SHALL follow the legacy thresholds.

#### Scenario: Accumulated within budget
- **WHEN** the accumulated actual is below the accumulated budget beyond the 8% warning threshold
- **THEN** the first insight is good with the "Acumulado dentro do orçamento gerencial" wording

#### Scenario: Greatest pressure group
- **WHEN** at least one group is over budget
- **THEN** the greatest-pressure insight names that group, its deviation, execution percentage, months over the budget, and the top three actual categories

#### Scenario: Latest-month overrun
- **WHEN** the latest selected month has an over-budget group
- **THEN** an insight for the latest month names that group and shows the actual, budget, and execution percentage

#### Scenario: Financial comparable reading
- **WHEN** a group name normalizes to include "financeiras"
- **THEN** the financial-comparable insight is present with the legacy wording about excluded financing movements

### Requirement: Action plan prioritizes over-budget groups

The screen SHALL render the "Onde agir primeiro" action plan with up to four
over-budget groups sorted by deviation descending, showing the execution percentage,
the months over the budget, a recurrence flag, the top three driving categories, and
the legacy group-specific guidance. When no group is over budget, the plan SHALL
render the legacy no-overrun insight.

#### Scenario: Over-budget priorities
- **WHEN** at least one group is over budget
- **THEN** each priority card shows the group, the amount above budget, the execution percentage, and the months-over count
- **AND** the card is critical when execution exceeds 1.25 and warning otherwise
- **AND** the guidance includes the top three categories with their amounts

#### Scenario: Recurring pressure
- **WHEN** a group is over budget in at least half of the selected months
- **THEN** its card includes the "pressão recorrente" wording

#### Scenario: No over-budget groups
- **WHEN** no group is over budget in the selected range
- **THEN** the action plan shows "Nenhum Grupo Omie acima do orçamento no período"

### Requirement: Execution table preserves the group drilldown

The screen SHALL render the "Execução orçamentária por Grupo Omie" table sorted by
deviation descending, with the legacy budget, actual, deviation, execution, and
situation columns, and SHALL allow expanding each group to show its category
composition rows. Categories SHALL NOT show an individual budget.

#### Scenario: Group row
- **WHEN** the table renders
- **THEN** each group row shows the detailed budget and actual, the signed deviation, the execution percentage, and a situation pill
- **AND** the situation is "Sem orçamento", "Crítico", "Atenção", or "Controlado" per the legacy thresholds

#### Scenario: Expand group details
- **WHEN** the user activates a group's drilldown toggle
- **THEN** the group's category rows become visible
- **AND** each category row states that the budget is controlled at the Grupo Omie level and shows its share of the group

#### Scenario: Unbudgeted group with movement
- **WHEN** a group has zero budget but positive actual
- **THEN** the situation is "Sem orçamento" and the execution cell shows "—"

### Requirement: Formatting and empty states match the legacy

The screen SHALL format KPI and insight amounts with `formatCurrency`, table amounts
with `formatCurrencyDetailed`, and rates with `formatPercent`, preserving the
`value || 0` and safe-division semantics, and SHALL render the legacy empty states
without fabricating figures.

#### Scenario: Currency and percent formatting
- **WHEN** the accumulated budget, actual, deviation, execution, and latest deviation are rendered
- **THEN** KPIs use zero-decimal currency, the table uses two-decimal currency, and percentages use one decimal

#### Scenario: Empty filtered table
- **WHEN** the filtered budget groups produce no table rows
- **THEN** the table shows a single spanning empty row instead of fabricated values
