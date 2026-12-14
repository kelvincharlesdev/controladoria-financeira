# debt-page Specification

## Purpose
The Gestão do endividamento screen: the `endividamento` tab entry point that presents the legacy consolidated debt KPIs, the health verdict, the target and new-debt guidance, the monthly evolution table, the method note, and the installment-projection KPIs, charts, and tables, replacing the placeholder.
## Requirements
### Requirement: Endividamento screen replaces the placeholder

The app SHALL render the "Gestão do endividamento" screen for the `endividamento`
tab, replacing the placeholder, with the legacy heading and description, the period
status pill, the consolidated analysis panels and table, the method note, and the
"Projeção de parcelas contratadas" section, and SHALL keep every other tab's
rendering unchanged.

#### Scenario: Selecting the endividamento tab
- **WHEN** the user selects the "Gestão do Endividamento" tab
- **THEN** the screen shows the "Gestão do endividamento" heading, the period status pill, the four consolidated KPI cards, the "É saudável pagar esse valor?", "Qual é a nossa meta?", and "Podemos pegar mais empréstimos?" panels, the "Evolução mensal · conforme a base" table, the method note, and the "Projeção de parcelas contratadas" section
- **AND** no placeholder text for the endividamento tab is rendered

#### Scenario: Other tabs are unaffected
- **WHEN** the user selects another tab
- **THEN** that tab's existing screen or placeholder renders as before

### Requirement: Closed and partial months derive from the imported cutoff

The screen SHALL treat months before the month of `dataQuality.baseCutoffDate` as
closed and that month as the partial current month. When the cutoff is missing or
invalid, it SHALL treat the whole year as closed. Consolidated metrics SHALL use only
closed months, while the evolution table SHALL list every month with revenue,
debt-service, or expense movement and SHALL mark the partial month with
"(parcial)".

#### Scenario: Cutoff month is partial
- **WHEN** the imported cutoff is in June and months January through June have movement
- **THEN** the consolidated metrics include January through May but not June
- **AND** the evolution table lists every movement month and labels the June row "Junho (parcial)"

#### Scenario: Cutoff after the last movement month
- **WHEN** the imported cutoff month is after the last month with movement according to the cutoff
- **THEN** every movement month counts as closed
- **AND** no evolution row is labeled "(parcial)"

#### Scenario: Missing cutoff
- **WHEN** the data has no valid cutoff date
- **THEN** every month of the year counts as closed

### Requirement: Consolidated KPI cards reproduce the legacy values and colors

The screen SHALL render four consolidated KPI cards derived from the closed months:
the average monthly revenue, the average monthly debt service, the consolidated
pressure, and the consolidated coverage. Each card SHALL show the legacy label, a
`formatCurrency` value (or `formatPercent` for pressure and `{number}x` for
coverage), the legacy note line, and the legacy accent color.

#### Scenario: Average revenue card
- **WHEN** closed months have revenue
- **THEN** "Faturamento médio mensal" shows the accumulated revenue divided by the number of closed months with revenue, formatted as zero-decimal currency
- **AND** its note reads "{n} mês(es) fechado(s) com faturamento"

#### Scenario: Average debt-service card
- **WHEN** closed months have debt service
- **THEN** "Serviço médio mensal da dívida" shows the accumulated debt service divided by the number of closed months with debt service, formatted as zero-decimal currency
- **AND** its note reads "{n} mês(es) fechado(s) com pagamento"

#### Scenario: Consolidated pressure card
- **WHEN** the accumulated closed-month revenue is greater than zero
- **THEN** "Pressão consolidada do período" shows the accumulated debt service divided by the accumulated revenue with one-decimal percent formatting and a green accent when it is at most 5% and a red accent otherwise
- **AND** its note reads "Serviço da dívida ÷ faturamento acumulado"

#### Scenario: No revenue base
- **WHEN** the accumulated closed-month revenue is zero
- **THEN** the pressure card shows "Sem base" and the coverage card shows "—"
- **AND** no division error is produced

#### Scenario: Consolidated coverage card
- **WHEN** closed months have debt service and a finite generation before debt
- **THEN** "Cobertura consolidada" shows the accumulated generation divided by the corresponding accumulated debt service with two-decimal `x` formatting and a green accent when it is at least 1.20x and a red accent otherwise
- **AND** its note reads "Geração acumulada ÷ serviço da dívida correspondente"

### Requirement: Health verdict reproduces the legacy readings

The screen SHALL render the "É saudável pagar esse valor?" panel with a subtitle
naming the last movement month, a top border and headline reflecting the consolidated
criteria, the legacy explanatory copy including the weak-month sentence, and the
average debt-service and average revenue line. The debt SHALL be healthy only when
consolidated pressure is at most 5% and consolidated coverage is at least 1.20x,
`warning` only when pressure is at most 10% and coverage at least 1.00x, otherwise
critical.

#### Scenario: Healthy debt
- **WHEN** consolidated pressure is at most 5% and consolidated coverage is at least 1.20x
- **THEN** the panel uses the green accent and the headline "SIM — pagamento em faixa saudável"
- **AND** the copy reports that both criteria were met

#### Scenario: Not healthy debt
- **WHEN** at least one consolidated criterion is not met
- **THEN** the panel uses the red accent when it is not in the warning band and the yellow accent when it is
- **AND** the headline reads "NÃO — pagamento fora da meta saudável"

#### Scenario: Weak months
- **WHEN** one or more closed months have monthly coverage below 1.00x
- **THEN** the copy lists those months after "a cobertura ficou abaixo de 1,00x em"
- **WHEN** no closed month has monthly coverage below 1.00x
- **THEN** the copy reads "Não houve mês com cobertura abaixo de 1,00x entre os meses avaliáveis."

### Requirement: Target and new-debt panels reproduce the legacy guidance

The screen SHALL render "Qual é a nossa meta?" with the "≤ 5% do faturamento" and
"≥ 1,20x geração ÷ serviço da dívida" references and the preliminary-limits note, and
"Podemos pegar mais empréstimos?" with the eligibility verdict, the matching copy,
and the "Condição para contratar" guidance. New debt SHALL be eligible only when the
debt is healthy and there are no weak months.

#### Scenario: Eligible for new debt
- **WHEN** the debt is healthy and no closed month has coverage below 1.00x
- **THEN** the new-debt panel headline reads "SIM, para avaliar uma nova operação" with the green accent and the eligibility copy

#### Scenario: Not eligible for new debt
- **WHEN** the debt is not healthy or a weak month exists
- **THEN** the new-debt panel headline reads "NÃO, neste momento" with the red accent and the caution copy
- **AND** the "Condição para contratar" guidance is always shown

### Requirement: Monthly evolution table reproduces legacy rows and thresholds

The screen SHALL render the "Evolução mensal · conforme a base" panel with the
columns Mês, Faturamento, Serviço da dívida, Pressão, Geração antes da dívida*, and
Cobertura estimada. Rows SHALL list movement months in calendar order, format currency
with `formatCurrency`, pressure with `formatPercent` or "—", and coverage as
`{number}x` or "—". Pressure and coverage cells SHALL use the legacy threshold colors
(green, amber, red). The partial month SHALL be labeled "(parcial)" and the footnote
about estimated managerial generation SHALL be preserved.

#### Scenario: Monthly row values
- **WHEN** a movement month has revenue and debt service
- **THEN** its row shows the formatted revenue, debt service, pressure percentage, generation before debt, and coverage multiple
- **AND** missing pressure or coverage renders "—"

#### Scenario: Pressure threshold colors
- **WHEN** a month's pressure is at most 5%
- **THEN** the pressure cell is green
- **WHEN** it is above 5% and at most 10%
- **THEN** the pressure cell is amber
- **WHEN** it is above 10%
- **THEN** the pressure cell is red

#### Scenario: Coverage threshold colors
- **WHEN** a month's coverage is at least 1.20x
- **THEN** the coverage cell is green
- **WHEN** it is at least 1.00x and below 1.20x
- **THEN** the coverage cell is amber
- **WHEN** it is below 1.00x
- **THEN** the coverage cell is red

### Requirement: Method note explains the consolidated calculation

The screen SHALL render the legacy "Como interpretar" method note describing the
accumulated-revenue pressure, the debt-service composition (rotativo + principal/
amortização + juros sobre empréstimos), the coverage consolidation rule, the
pressure ≤ 5% and coverage ≥ 1.20x classification, and the partial-month exclusion.

#### Scenario: Method note content
- **WHEN** the screen renders
- **THEN** the method note explains that pressure uses accumulated revenue, coverage uses only months with generation and debt service, and the current month stays visible but is excluded from consolidated indicators

### Requirement: Installment projection renders KPIs and charts

When `debtProjection` has months, the screen SHALL render the "Projeção de parcelas
contratadas" section with five KPI cards (total future installments, initial
commitment, monthly peak with its month, last monthly commitment, and monthly
reduction over the period), a monthly commitment line chart, and a per-institution
exposure bar chart. Institution count SHALL be dynamic (supporting both the 5+G and
6+H layouts) and charts SHALL render through the client-only chart component.

#### Scenario: Projection KPI cards
- **WHEN** the projection has months
- **THEN** the KPI cards show the sum of monthly totals, the first month total, the highest monthly total with its month label, the last month total, and the difference between the first and last totals
- **AND** each value uses zero-decimal currency formatting

#### Scenario: Monthly line chart
- **WHEN** the projection has months
- **THEN** the line chart plots the monthly totals against month labels, using the legacy red line with a translucent fill and a currency axis

#### Scenario: Institution bar chart
- **WHEN** the projection has institutions
- **THEN** a horizontal bar chart plots each institution's accumulated projection sorted from largest to smallest, using the legacy yellow bars and a currency axis

#### Scenario: Dynamic institution count
- **WHEN** the projection was parsed from a 5-institution or 6-institution layout
- **THEN** every projection table and chart reflects the actual institution names and count without a hardcoded limit

### Requirement: Projection tables reproduce the legacy exposure views

The screen SHALL render the "Resumo anual", "Exposição por instituição", and "Fluxo
mensal detalhado" tables. The annual table SHALL group months by year with total,
monthly average, and highest monthly amount. The institution table SHALL show each
institution's total projected amount and last month with a positive value (or "-").
The detail table SHALL show one row per month with every institution value and the
bold monthly total.

#### Scenario: Annual summary
- **WHEN** the projection spans multiple years
- **THEN** each year row shows the year, the sum of its monthly totals, the monthly average, and the highest monthly total

#### Scenario: Institution exposure
- **WHEN** an institution has projected values
- **THEN** its row shows the accumulated total and the label of the last month with a positive value
- **WHEN** an institution has no positive value
- **THEN** its last-commitment cell shows "-"

#### Scenario: Detailed monthly flow
- **WHEN** the projection has months and institutions
- **THEN** the detail header lists Mês, every institution, and "Total mensal"
- **AND** each row shows the month label, every institution value, and the bold monthly total

### Requirement: Projection absent data keeps the page stable

When `debtProjection` is absent or has no months, the screen SHALL keep the
consolidated analysis visible and SHALL NOT fabricate projection values or throw.

#### Scenario: No projection data
- **WHEN** the imported data has no debt projection
- **THEN** the consolidated analysis still renders from the expense/revenue base
- **AND** the projection section shows an empty-state note instead of KPI cards, charts, or tables
- **AND** no console error or crash occurs

### Requirement: Formatting, empty states, and chart formatting match the legacy

The screen SHALL format amounts with `formatCurrency` (zero decimals), ratios with
`formatNumber` and an `x` suffix, and rates with `formatPercent` (one decimal),
preserving the `value || 0` and safe-division semantics. Projection charts SHALL use a
zero-decimal currency axis and tooltip and SHALL remain static-export safe.

#### Scenario: Currency and ratio formatting
- **WHEN** KPI values, table cells, and projection values are rendered
- **THEN** monetary values use zero-decimal currency, rates use one-decimal percent, and coverage uses two decimals with `x`

#### Scenario: Static-export safety
- **WHEN** the page renders without a browser
- **THEN** no Chart.js code executes during static rendering
- **AND** the chart canvases still expose accessible labels
