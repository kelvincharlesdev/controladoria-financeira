# indicators-page Specification

## Purpose
The Indicadores financeiros screen: the `indicadores` tab entry point that presents the legacy liquidity and solvency KPIs, indicator and weekly-window filters, the weekly evolution chart with target bands, the executive insights, the weekly and monthly indicator history table, and the managerial pressure panel comparing closed months, replacing the placeholder.
## Requirements
### Requirement: Indicadores screen replaces the placeholder

The app SHALL render the "Indicadores financeiros" screen for the `indicadores` tab,
replacing the placeholder, with the legacy heading and description, the "Liquidez e
solvência" panel, the indicator filters, the "Evolução semanal" chart, the "Análise
gerencial" insights, the "Histórico dos indicadores" table, and the "Indicadores
gerenciais" panel, and SHALL keep every other tab's rendering unchanged.

#### Scenario: Selecting the indicadores tab
- **WHEN** the user selects the "Indicadores" tab
- **THEN** the screen shows the "Indicadores financeiros" heading, the "Liquidez e solvência" panel, the "Indicador no gráfico" and "Janela semanal" filters, the "Evolução semanal" chart, the "Análise gerencial" panel, the "Histórico dos indicadores" table, and the "Indicadores gerenciais" panel
- **AND** no placeholder text for the indicadores tab is rendered

#### Scenario: Other tabs are unaffected
- **WHEN** the user selects another tab
- **THEN** that tab's existing screen or placeholder renders as before

### Requirement: Indicator KPI cards reproduce the legacy values and notes

The screen SHALL render one KPI card per imported indicator in import order, each
showing the indicator name, the latest value, a note with the goal, weekly
variation, monthly variation, and reading, and an accent that reflects the goal
status. Solvency values SHALL be normalized and rendered with `formatNumber` and a
"%"; other indicators SHALL use `formatNumber`.

#### Scenario: Indicator with a defined target
- **WHEN** an indicator has both minimum and maximum targets and a latest value
- **THEN** its note begins with "Meta: {mínimo} a {máximo}"
- **AND** the weekly line reads "Sem semana anterior" or an arrow with the absolute weekly variation "vs semana anterior"
- **AND** the monthly line reads "Sem fechamento anterior" or an arrow with the absolute monthly variation "vs mês anterior"
- **AND** the reading is the legacy target status label

#### Scenario: Indicator without a defined target
- **WHEN** an indicator has no minimum target, or has no maximum target and is not solvency
- **THEN** its note shows "Meta gerencial: não definida"
- **AND** its accent is the neutral blue accent

#### Scenario: Solvency indicator
- **WHEN** the indicator is solvency
- **THEN** its note shows "Meta gerencial: ≥ 100%"
- **AND** its value is the normalized solvency percentage rendered with two decimals and a "%"
- **AND** its reading is "Meta atingida" when the normalized value is at least 100 and "Abaixo da meta" otherwise

#### Scenario: Missing latest value
- **WHEN** an indicator has no valid latest value
- **THEN** its value cell shows "—"

### Requirement: Filters select the indicator and weekly window

The screen SHALL provide an "Indicador no gráfico" select over the five canonical
indicators and a "Janela semanal" select over the last 8, 12, 24, and 52
measurements, defaulting to the first indicator and 12. A selected indicator that is
not present after a new import SHALL fall back to the first indicator.

#### Scenario: Default filters
- **WHEN** the screen first renders with imported data
- **THEN** the indicator select starts on Liquidez Corrente
- **AND** the window select starts on "Últimas 12 semanas"

#### Scenario: Indicator options use canonical identity
- **WHEN** the imported data uses canonical ids (`current`, `dry`, `immediate`, `general`, `solvency`)
- **THEN** the indicator options are Liquidez Corrente, Liquidez Seca, Liquidez Imediata, Liquidez Geral, and Grau de Solvência in that order

#### Scenario: Seed indicators resolved by name
- **WHEN** the indicators use descriptive ids but the canonical display names
- **THEN** selecting an indicator still matches it by its normalized name
- **AND** its history values populate the matching canonical column

#### Scenario: Missing selection after import
- **WHEN** the previously selected indicator is no longer present in the imported data
- **THEN** the chart and KPI selection fall back to the first indicator

### Requirement: Weekly evolution chart shows measurements and target bands

The screen SHALL render the "Evolução semanal" panel with a line chart of the last
`window` measurements of the selected indicator, formatted as `dd/MM/yy` labels, with
dashed minimum and maximum target lines whenever the corresponding bound is defined.
Solvency measurements SHALL be plotted as normalized percentages.

#### Scenario: Target bands
- **WHEN** the selected indicator has a minimum and maximum target
- **THEN** the chart shows the indicator line, a dashed "Meta mínima" line, and a dashed "Meta máxima" line
- **AND** each target line spans every plotted measurement

#### Scenario: Solvency without maximum
- **WHEN** the selected indicator is solvency with a minimum target and no maximum target
- **THEN** the chart shows the dashed minimum line
- **AND** no maximum target line is shown

#### Scenario: Window limits measurements
- **WHEN** the selected window is 8 and the indicator has more than 8 measurements
- **THEN** the chart plots only the most recent 8 measurements

### Requirement: Executive insights reproduce the legacy order and cap

The screen SHALL render the "Análise gerencial" insight cards in legacy order: the
highest-priority critical, warning, or good status reading, the improving weekly-trend
reading, the worsening weekly-trend reading, and the largest monthly movement, capped
at four cards. Levels SHALL follow the legacy thresholds and only indicators with a
defined minimum target SHALL participate in the status reading.

#### Scenario: Critical indicator first
- **WHEN** at least one indicator with a minimum target has a critical status
- **THEN** the first insight names the first such indicator and reports its latest value, target range, and weekly variation when available

#### Scenario: No critical or warning
- **WHEN** no indicator with a minimum target is critical or warning but at least one is good
- **THEN** the first insight reads "Liquidez sem criticidade imediata" and reports the count of good indicators

#### Scenario: Weekly movement readings
- **WHEN** indicators have a previous measurement and a defined minimum target
- **THEN** an improving insight lists the favorable indicators
- **AND** a worsening insight lists the remaining indicators with a critical level when any weekly trend is critical and warning otherwise

#### Scenario: Largest monthly movement
- **WHEN** indicators have both a current and previous monthly close
- **THEN** an insight reports the indicator with the largest absolute monthly variation, its previous and current month labels, and the signed variation
- **AND** its level follows the managerial trend for that movement

#### Scenario: Insight cap
- **WHEN** more than four insights are produced
- **THEN** only the first four are rendered

### Requirement: History table toggles weekly and monthly views

The screen SHALL render the "Histórico dos indicadores" panel with "Semanal" and
"Mensal" tabs defaulting to "Mensal", a header with the five canonical indicator
columns in legacy order, and rows with the date or month label and each indicator's
value. Weekly rows SHALL be sorted descending and capped at 24; solvency values SHALL
append "%" and missing values SHALL render "—".

#### Scenario: Monthly view
- **WHEN** the history mode is "Mensal"
- **THEN** the first column header is "Mês"
- **AND** each row shows the monthly close label (for example "nov./2026") and the monthly close value of each indicator

#### Scenario: Weekly view
- **WHEN** the user activates the "Semanal" tab
- **THEN** the first column header is "Semana"
- **AND** at most 24 rows are shown with `dd/MM/yy` labels

#### Scenario: Missing indicator values
- **WHEN** an indicator has no value for a row
- **THEN** that cell shows "—"

#### Scenario: Empty history
- **WHEN** there is no weekly history
- **THEN** the weekly table shows "Sem histórico semanal disponível."
- **WHEN** there is no monthly history
- **THEN** the monthly table shows "Sem fechamentos mensais disponíveis."

### Requirement: Managerial indicators panel compares closed months

The screen SHALL render the "Indicadores gerenciais" panel with a "Mês analisado"
select over the months with revenue, defaulting to the latest such month, and the
"Pressão dos investimentos" and "Pressão sobre empréstimos" KPI cards. Each card
SHALL show the monthly percentage and a note with the goal, reading, service
composition where applicable, and comparison with the previous closed month.

#### Scenario: Default month
- **WHEN** the screen renders with imported data
- **THEN** the month select options are the months with revenue in year 2026
- **AND** the selected month is the latest month with revenue

#### Scenario: Investment pressure card
- **WHEN** the selected closed month has revenue
- **THEN** the investment pressure card shows the investments-to-revenue percentage
- **AND** its note includes "Meta gerencial de pressão: 2% a 5% do faturamento", an analysis reading for the below/in/above range, and a comparison with the previous closed month or "Sem mês anterior para comparação"

#### Scenario: Loan pressure card
- **WHEN** the selected closed month has revenue
- **THEN** the loan pressure card shows the debt-service-to-revenue percentage
- **AND** its note includes the dynamic sustainable-pressure limit, "Composição: Rotativo + principal/amortização + juros de empréstimos", the month's debt service in `formatCurrency`, and a comparison with the previous closed month

#### Scenario: Invalid saved month
- **WHEN** the previously selected month is not among the closed months after an import
- **THEN** the panel falls back to the latest closed month

### Requirement: Managerial pressure chart and decision insights

The screen SHALL render the "Pressões sobre o faturamento" monthly line chart with
the investment and loan pressure percentages over the closed months, and the "Leitura
para decisão" insights in legacy order: the investment-pressure change, the
loan-pressure change, the investment-coverage reading, and the debt reading including
the Rotativo composition, capped at four.

#### Scenario: Pressure chart series
- **WHEN** there are closed months
- **THEN** the chart shows one investment-pressure line and one loan-pressure line aligned to the closed-month three-letter labels
- **AND** the values are percentages rendered on a percent axis
- **AND** the chart is rendered through the client-only chart component

#### Scenario: Pressure changed month over month
- **WHEN** a previous closed month exists
- **THEN** an insight reports the previous and current percentage, the signed change, and the "pontos percentualis" wording (legacy typo preserved), with a warning level when the pressure increased and good otherwise

#### Scenario: Investment coverage reading
- **WHEN** the selected month has a non-null investment coverage
- **THEN** an insight reads critical when generation is negative, warning when coverage is below 1, and good when coverage is at least 1

#### Scenario: Debt reading includes Rotativo
- **WHEN** the selected month is a closed month
- **THEN** an insight reports the debt service, the Rotativo, principal/amortization, and loan interest amounts, and the managerial coverage
- **AND** it is good when coverage is at least 1 and critical otherwise

#### Scenario: Insight cap
- **WHEN** more than four managerial insights are produced
- **THEN** only the first four are rendered

### Requirement: Formatting and empty states match the legacy

The screen SHALL format indicator values and insight amounts with `formatNumber`,
rates with `formatPercent`, and managerial debt-service amounts with
`formatCurrency`, preserving the `value || 0` and safe-division semantics, and SHALL
render legacy empty states without fabricating figures.

#### Scenario: Currency and percent formatting
- **WHEN** KPI values, comparisons, and insight sentences are rendered
- **THEN** indicator values use two-decimal numbers and percentages use one decimal
- **AND** managerial debt-service amounts use zero-decimal currency

#### Scenario: No closed months
- **WHEN** no month has revenue
- **THEN** the managerial panel shows "Sem base para análise."
- **AND** no KPI, chart, or insight value is fabricated
