# pricing-page Specification

## Purpose
TBD - created by syncing change migrate-page-pricing. Update Purpose after archive.
## Requirements
### Requirement: Precificação screen rendering

The `precificacao` tab SHALL render the Precificação analysis screen instead of a
placeholder. The screen SHALL show the pt-BR heading "Precificação", the subtitle
"Rateio gerencial de despesas por peça, usando a mesma base de despesas importada
no dashboard.", the analysis-period panel, the "Rateio 1 — Mão de Obra" and
"Demais Despesas" panels, and the "Composição dos Rateios" panel. Other tabs
SHALL keep their current placeholder behavior.

#### Scenario: Pricing tab shows the analysis
- **WHEN** the user activates the Precificação tab
- **THEN** the pricing screen SHALL render with its heading, period panel, both rateio panels, and the composition panel

#### Scenario: Other tabs are unaffected
- **WHEN** the user activates any tab other than Precificação
- **THEN** that tab SHALL render its existing page or placeholder and SHALL NOT render the pricing panels

### Requirement: Analysis period selection

The screen SHALL provide labeled "Mês inicial" and "Mês final" selects containing
the twelve pt-BR month names, defaulting to April (index 3) and September (index
8). The selected range SHALL be normalized so the start is never after the end,
and the "Meses no período" count SHALL equal the number of months from start to
end inclusive. Changing either select SHALL recompute the totals, averages,
scenarios, and composition without reloading the page.

#### Scenario: Legacy default period
- **WHEN** the screen first renders
- **THEN** the start select SHALL show Abril, the end select SHALL show Setembro, and the month count SHALL be 6

#### Scenario: Reversed selection is normalized
- **WHEN** the user selects a start month later than the end month
- **THEN** the range SHALL use the earlier month as start and the later month as end, and the count SHALL reflect that inclusive span

#### Scenario: Changing the period recomputes values
- **WHEN** the user changes the start or end month
- **THEN** the labor and other totals, averages, scenarios, and composition SHALL update for the new inclusive range

### Requirement: Labor rateio totals and averages

The "Rateio 1 — Mão de Obra" panel SHALL include only `Despesas com Pessoal`
categories present in the labor allowlist. It SHALL show "Total no período" as
the sum of those categories over the selected months and "Média mensal" as that
total divided by the selected month count. The subtitle SHALL state that the
rateio considers the labor categories, and the calculation note SHALL match the
legacy wording.

#### Scenario: Labor total sums only allowlisted personal categories
- **WHEN** the selected range has allowlisted labor values and a personal category that is not allowlisted
- **THEN** the labor total SHALL include only the allowlisted values and the average SHALL divide that total by the month count

#### Scenario: Empty labor range shows zero
- **WHEN** no allowlisted labor category has movement in the selected range
- **THEN** the labor total and average SHALL display as zero currency rather than a blank

### Requirement: Other rateio totals and averages

The "Demais Despesas" panel SHALL include only categories in the other pricing
allowlist and SHALL exclude every `Despesas com Pessoal` category. It SHALL show
"Total no período" and "Média mensal" computed over the selected months and
month count, with the legacy subtitle and calculation note.

#### Scenario: Other total excludes personal expenses
- **WHEN** a `Despesas com Pessoal` category is present in the selected range
- **THEN** it SHALL NOT contribute to the other total or average

#### Scenario: Other total excludes non-allowlisted categories
- **WHEN** a category outside the other allowlist has movement in the selected range
- **THEN** it SHALL NOT contribute to the other total or average

### Requirement: Cost-per-piece scenarios

Each rateio panel SHALL render a cost-per-piece scenario table for the fixed piece
volumes 5.000, 5.500, 5.800, 6.000, 6.800, and 7.500 pieces per month. Each row
SHALL show the volume as "N peças/mês" and the cost per piece as the panel's
monthly average divided by that volume, formatted as two-decimal BRL currency.
The 6.000 row SHALL carry the legacy top-border highlight.

#### Scenario: Scenario cost uses the monthly average
- **WHEN** the labor monthly average is 465.157,99
- **THEN** the 5.000 row SHALL show that average divided by 5.000, formatted to two decimals

#### Scenario: Highlighted volume
- **WHEN** the scenario table renders
- **THEN** the 6.000 pieces/month row SHALL be visually distinguished with the legacy top border and the other rows SHALL not be

### Requirement: Composition breakdown

The "Composição dos Rateios" panel SHALL list `Despesas com Pessoal` first,
followed by the other pricing groups in the fixed allowlist order. For each group
it SHALL compute the period total of its allowlisted categories over the selected
months, omit categories whose period value is zero, sort remaining categories
alphabetically by pt-BR name, and omit the whole group when its total is zero.
Each group row SHALL show the group name and total, and SHALL toggle the
visibility of its category rows. When no group has a non-zero total, the panel
SHALL show the pt-BR empty state "Sem despesas elegíveis no período selecionado."

#### Scenario: Groups and categories follow the allowlist
- **WHEN** the selected range has movement in multiple pricing groups
- **THEN** the composition SHALL show `Despesas com Pessoal` first, the other groups in allowlist order, and only their allowlisted categories

#### Scenario: Zero categories and groups are omitted
- **WHEN** a category or an entire group has a zero period total
- **THEN** that category row SHALL be omitted and, if the group total is zero, the group row SHALL be omitted

#### Scenario: Categories are alphabetical
- **WHEN** a group has multiple non-zero categories
- **THEN** its category rows SHALL be ordered alphabetically using pt-BR comparison

#### Scenario: Empty composition state
- **WHEN** no allowlisted group has a non-zero total in the selected range
- **THEN** the panel SHALL show "Sem despesas elegíveis no período selecionado."

### Requirement: Accessible collapsible composition

Each composition group SHALL be exposed as a keyboard-operable toggle with an
accessible name containing the group name, an `aria-expanded` state, and a
controlled category region. Activating the toggle SHALL switch its expanded
state and show or hide its category rows. The period selects SHALL have
programmatic labels.

#### Scenario: Toggle expands categories
- **WHEN** the user activates a collapsed composition group
- **THEN** its category rows SHALL become visible and `aria-expanded` SHALL be true

#### Scenario: Keyboard operation
- **WHEN** the user reaches a composition group with the keyboard
- **THEN** the toggle SHALL be focusable and activatable without a pointer

#### Scenario: Selects are labeled
- **WHEN** the period selects are inspected
- **THEN** each SHALL have a programmatic label matching "Mês inicial" and "Mês final"

### Requirement: Pricing data source and boundaries

The pricing screen SHALL read expenses through the application provider hooks and
SHALL recompute when the provider data changes, including after a successful
import. Containers and components SHALL NOT read `localStorage` or import
`src/core/domain` or `src/core/import` directly; they SHALL use hooks and the
existing `src/core/format` helpers. Pricing values SHALL use two-decimal BRL
currency formatting and SHALL NOT display fabricated figures.

#### Scenario: Import refreshes pricing
- **WHEN** a successful import replaces the provider data while Precificação is open
- **THEN** the pricing totals, scenarios, and composition SHALL reflect the new expense groups

#### Scenario: Data is read through hooks
- **WHEN** the pricing container and components are linted
- **THEN** no boundary violation SHALL be reported and no `localStorage` access SHALL be present

#### Scenario: Currency formatting is preserved
- **WHEN** pricing totals, averages, and per-piece costs are rendered
- **THEN** they SHALL use two-decimal pt-BR BRL formatting
