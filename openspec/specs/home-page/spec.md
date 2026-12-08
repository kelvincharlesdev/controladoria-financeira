# home-page Specification

## Purpose
The Início executive screen: the `home` tab entry point that ties revenue, expenses, budget execution, indicators, and delinquency together for the selected analysis period, replacing the generic placeholder.
## Requirements
### Requirement: Início screen rendering

The `home` tab SHALL render the Início executive screen instead of a placeholder.
The screen SHALL show the analysis-period panel, a grid of four KPI cards
("Receita Líquida", "Despesas Totais", "Resultado Operacional", "Margem
Operacional"), the "Faturamento x Despesas" and "Orçamento x Realizado" chart
panels, the "Indicadores Financeiros" panel, and the "Inadimplência Revendedores"
panel. Every other tab SHALL keep its current page or placeholder.

#### Scenario: Home tab shows the executive screen
- **WHEN** the user activates the Início tab
- **THEN** the screen SHALL render the period panel, the four KPI cards, both bar-chart panels, the indicator panel, and the delinquency panel

#### Scenario: Other tabs are unaffected
- **WHEN** the user activates any tab other than Início
- **THEN** that tab SHALL render its existing page or placeholder and SHALL NOT render the Início panels

### Requirement: Analysis period selection

The screen SHALL provide labeled "Mês inicial" and "Mês final" selects containing
the twelve pt-BR month names. The initial range SHALL start at Janeiro and end at
the last active month. When the active-month list is empty, the end SHALL fall
back to Setembro, matching the legacy `ACTIVE_MONTHS.at(-1) || "Setembro"` guard.
The range SHALL be normalized so the start is never after the end; changing the
start past the end SHALL move the end to the start, and changing the end before
the start SHALL move the start to the end. The KPI note SHALL report the inclusive
selected-month count. Changing either select SHALL recompute the KPIs, charts, and
delinquency series without reloading.

#### Scenario: Legacy default period with seed data
- **WHEN** the screen renders with the seed active months Janeiro through Junho
- **THEN** the start select SHALL show Janeiro, the end select SHALL show Junho, and the month count note SHALL report 6 months

#### Scenario: Fallback end month
- **WHEN** the active-month list is empty
- **THEN** the end select SHALL default to Setembro

#### Scenario: Reversed selection is normalized
- **WHEN** the user selects a start month later than the current end month
- **THEN** the end SHALL move to the new start and the range SHALL remain valid

#### Scenario: Changing the period recomputes values
- **WHEN** the user changes the start or end month
- **THEN** the KPI values, both bar-chart series, and the delinquency series SHALL update for the new inclusive range

### Requirement: Executive KPI cards

The screen SHALL render four KPI cards with the legacy labels and computation.
"Receita Líquida" SHALL sum revenue totals over selected months and count only
positive values. "Despesas Totais" SHALL sum managerial expense groups over all
selected months after excluding financing cash movements. "Resultado Operacional"
SHALL equal revenue total minus expense total. "Margem Operacional" SHALL equal
result divided by revenue total only when the revenue total is positive, otherwise
null.

Currency values SHALL use `formatCurrency` (zero decimals) and the margin SHALL
use `formatPercent` (one decimal). When the revenue total is not positive, "Receita
Líquida" and "Resultado Operacional" SHALL display "Aguardando" and the margin
SHALL display "—". The revenue card note SHALL report the month count, the result
note SHALL state whether revenue is above or below expenses (or "Sem faturamento
comparável" without revenue), and the expense and margin notes SHALL match the
legacy wording.

#### Scenario: Seed KPI values
- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** "Receita Líquida" SHALL show R$ 75.000, "Despesas Totais" SHALL show R$ 39.600, "Resultado Operacional" SHALL show R$ 35.400, and "Margem Operacional" SHALL show 47,2%

#### Scenario: No revenue fallback
- **WHEN** no selected month has positive revenue
- **THEN** "Receita Líquida" and "Resultado Operacional" SHALL show "Aguardando", the margin SHALL show "—", and the result note SHALL show "Sem faturamento comparável"

#### Scenario: Negative result note
- **WHEN** expenses exceed a positive revenue total
- **THEN** the result note SHALL show "Despesas acima do faturamento"

#### Scenario: Financing movements are excluded
- **WHEN** a selected month includes `Empréstimos Bancários Rotativo`, `Pagamento de Empréstimos`, or `Estorno de Antecipação de Títulos`
- **THEN** those values SHALL NOT contribute to "Despesas Totais", the result, or the margin

### Requirement: Revenue versus expense chart

The "Faturamento x Despesas" panel SHALL render a bar chart labeled "Evolução
mensal (R$)" with month labels abbreviated to their first three letters. It SHALL
contain a "Faturamento" series from monthly revenue totals and a "Despesas" series
from monthly managerial expenses over the selected range, using the legacy colors
and legend position.

#### Scenario: Series match the selected range
- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** the chart labels SHALL be Jan, Fev, Mar, Abr, Mai, Jun and the Faturamento series SHALL be 10000, 11000, 12000, 13000, 14000, 15000

#### Scenario: Expenses exclude financing movements
- **WHEN** a selected month has a financing cash movement category
- **THEN** that value SHALL be absent from the Despesas series

### Requirement: Budget versus actual chart

The "Orçamento x Realizado" panel SHALL render a bar chart labeled "Evolução
mensal (R$)" with abbreviated month labels and an "Orçado" series from summed
budget groups and a "Realizado" series from summed budget-group actuals over the
selected range, using the legacy colors and legend position. Values SHALL be read
directly from the budget groups without a financing filter, matching the legacy
chart.

#### Scenario: Budget and actual series
- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** the Orçado series SHALL be 6600, 6640, 6680, 6720, 6760, 6800 and the Realizado series SHALL be 6500, 6540, 6580, 6620, 6660, 6700

#### Scenario: Missing budget slot is zero
- **WHEN** a selected month has a zero or missing budget slot in the budget groups
- **THEN** that month SHALL contribute zero to the Orçado series

### Requirement: Latest-indicator summary

The "Indicadores Financeiros" panel SHALL show the latest available value for each
indicator, using the most recent finite observation, filtering out indicators with
no finite value, and rendering at most five rows. The value SHALL be formatted with
`formatNumber` (two decimals): the solvency indicator SHALL be normalized to a
percentage and suffixed with "%", and every other indicator SHALL be suffixed with
"x". Each row SHALL show an indicator name and a status label computed as: good
("Adequado") when solvency is at least 100 or a non-solvency value is within its
min/max range; critical ("Crítico") when solvency is below 80 or a non-solvency
value is below 80% of its minimum or above 120% of its maximum; otherwise attention
("Atenção"). When no indicator has a finite value, the panel SHALL show "Sem
indicadores disponíveis."

#### Scenario: Seed indicator rows and statuses
- **WHEN** the seed indicators render
- **THEN** the five rows SHALL be Liquidez Corrente 2,00x Adequado, Liquidez Seca 1,50x Adequado, Liquidez Imediata 0,50x Atenção, Liquidez Geral 1,80x Adequado, and Grau de Solvência 150,00% Adequado

#### Scenario: Solvency percentage normalization
- **WHEN** the solvency indicator has a fractional value at or below 10
- **THEN** it SHALL be multiplied by 100 before display and status evaluation

#### Scenario: Critical threshold
- **WHEN** a non-solvency indicator is below 80% of its minimum or above 120% of its maximum
- **THEN** its status SHALL be "Crítico"

#### Scenario: Empty indicators fallback
- **WHEN** no indicator has a finite value
- **THEN** the panel SHALL show "Sem indicadores disponíveis."

### Requirement: Delinquency chart

The "Inadimplência Revendedores" panel SHALL render a chart labeled "Percentual
devolvido e valor financeiro por mês" with abbreviated month labels, a
"Valor devolvido" bar series, and a "Taxa de devolução" line series on a secondary
percentage axis. For each selected month, the value SHALL be the summed returned
amount and the rate SHALL be returned divided by deposited. A month SHALL be
treated as without data (null value and null rate) when it has no records or zero
deposited volume, so the chart shows a gap instead of zero.

#### Scenario: Seed delinquency series
- **WHEN** the seed data renders over Janeiro through Junho
- **THEN** Janeiro SHALL show returned 10 with rate 1% and Fevereiro returned 20 with rate 2,5%, while Março through Junho SHALL be null

#### Scenario: Zero-deposit month is a gap
- **WHEN** a selected month has records but zero deposited volume
- **THEN** its returned value and rate SHALL be null and SHALL NOT be rendered as zero

### Requirement: Panel shortcut navigation

The screen SHALL render the legacy panel shortcuts: "Abrir análise ↗" on the
revenue×expense panel targeting the Faturamento x Despesas tab, "Abrir análise ↗"
on the budget panel targeting Orçamento x Realizado, "Ver todos ↗" targeting
Indicadores, and "Ver inadimplência ↗" targeting Inadimplência. Activating a
shortcut SHALL switch the shell's active tab without changing the URL.

#### Scenario: Shortcut switches tabs
- **WHEN** the user activates "Abrir análise ↗" on the Faturamento x Despesas panel
- **THEN** the shell SHALL activate the Faturamento x Despesas tab

#### Scenario: Navigation stays client-side
- **WHEN** a shortcut is activated
- **THEN** the active tab SHALL change without a route or URL change

### Requirement: Chart rendering and accessibility

Charts SHALL render through a client-only canvas component that does not execute
Chart.js during server or static-markup rendering. Each canvas SHALL expose an
accessible label describing its panel, and the chart panels SHALL keep their pt-BR
titles and subtitles. The screen SHALL remain renderable with `renderToStaticMarkup`
without a DOM.

#### Scenario: Static render does not load Chart.js
- **WHEN** the Início screen is rendered with `renderToStaticMarkup`
- **THEN** it SHALL produce canvas markup with accessible labels without throwing or requiring a DOM

#### Scenario: Chart initializes on the client
- **WHEN** the Início screen mounts in the browser
- **THEN** each canvas SHALL draw its configured series

#### Scenario: Charts are labeled
- **WHEN** a chart canvas is inspected
- **THEN** it SHALL expose an accessible name matching its panel

### Requirement: Home data source, boundaries, and formatting

The Início screen SHALL read data through provider hooks and SHALL recompute when
provider data changes, including after a successful import. Containers, blocks, and
components SHALL NOT read `localStorage` or import `src/core/domain` or
`src/core/import` directly; they SHALL use hooks and existing `src/core/format`
helpers. Monetary values SHALL use `formatCurrency`, percentages `formatPercent`,
and indicator numbers `formatNumber`, matching the legacy Intl output. The screen
SHALL NOT display fabricated figures.

#### Scenario: Import refreshes Início
- **WHEN** a successful import replaces the provider data while Início is open
- **THEN** the KPIs, charts, indicators, and delinquency series SHALL reflect the new data

#### Scenario: Data is read through hooks
- **WHEN** the Início container, blocks, and chart component are linted
- **THEN** no boundary violation SHALL be reported and no direct `localStorage` access SHALL be present

#### Scenario: Formatting parity
- **WHEN** monetary, percentage, and indicator values are rendered
- **THEN** they SHALL use zero-decimal currency, one-decimal percent, and two-decimal number formatting respectively
