# domain-calculations Specification

## Purpose
TBD - created by syncing change migrate-core-domain. Update Purpose after archive.
## Requirements
### Requirement: Month range selection
The system SHALL select analysis months from a supplied active-month list using normalized start and end indices, without reading the DOM or global state.

#### Scenario: Reversed indices are normalized
- **WHEN** a caller requests start index 5 and end index 2 over a twelve-month active list
- **THEN** the result SHALL have start 2, end 5, and the four months from index 2 through index 5 in chronological order

#### Scenario: Range is limited to the supplied active months
- **WHEN** the requested end index exceeds the supplied active-month list
- **THEN** the returned months SHALL stop at the last supplied active month and SHALL NOT invent future months

### Requirement: Managerial expense classification
The system SHALL classify financing cash movements and SHALL exclude them from managerial expense totals. The excluded categories are `Empréstimos Bancários Rotativo`, `Pagamento de Empréstimos`, and `Estorno de Antecipação de Títulos`, matched accent- and case-insensitively. Tariffs, IOF, generic interest, and fines SHALL remain managerial expenses.

#### Scenario: Financing cash movements are excluded
- **WHEN** an expense group has a category normalized to `emprestimos bancarios rotativo`, `pagamento de emprestimos`, or `estorno de antecipacao de titulos`
- **THEN** the classification SHALL mark it as a financing cash movement and it SHALL be omitted from managerial expense aggregation

#### Scenario: Interest and fees remain expenses
- **WHEN** an expense group has a category such as `Juros sobre Empréstimos`, `Tarifas Bancárias`, `IOF`, `Juros e Multas`, or `Juros de Emprestimos Rotativo`
- **THEN** the classification SHALL keep it as a managerial expense

### Requirement: Revenue calculations
The system SHALL calculate revenue totals, targets, target presence, and channel aggregation over a selected month range. A missing revenue SHALL be treated as zero. A channel SHALL be included only when its period revenue is non-zero or its period target is non-zero. Attainment SHALL be `revenue ÷ target` only when the target is non-zero, otherwise null.

#### Scenario: Totals and targets are read per month
- **WHEN** a revenue total exists for a month with revenue 100 and target 80
- **THEN** the total SHALL be 100 and the target SHALL be 80

#### Scenario: Missing target is null
- **WHEN** a revenue total for a month has `target: null`
- **THEN** the target lookup SHALL return null and channel aggregation SHALL not treat it as zero

#### Scenario: Channel aggregation over a range
- **WHEN** a channel has monthly revenue values within the selected range and targets are present
- **THEN** the channel result SHALL contain summed revenue, summed target, difference, and attainment

### Requirement: Revenue versus expense comparison
The system SHALL build per-month revenue×expense rows over a selected range, including revenue growth, expense growth, expense-to-revenue ratio, and operational efficiency (`1 − ratio`). Growth values SHALL be null when the previous value is absent or zero. Comparable totals SHALL include only months with positive revenue.

#### Scenario: Ratio and efficiency for a month with revenue
- **WHEN** a month has revenue 200 and expense 150
- **THEN** the ratio SHALL be 0.75 and operational efficiency SHALL be 0.25

#### Scenario: No revenue produces no ratio
- **WHEN** a month has revenue 0 and expense 50
- **THEN** the ratio and operational efficiency SHALL be null for that month

### Requirement: Expense aggregation and ranking
The system SHALL aggregate managerial expense groups monthly over a selected range, and SHALL produce group totals, category totals, an ordered ranking, and category concentration relative to a supplied total.

#### Scenario: Monthly aggregation aligns to range offsets
- **WHEN** a group has actual values for a selected range
- **THEN** the monthly array SHALL contain one sum per selected month in chronological order

#### Scenario: Ranking is descending
- **WHEN** category totals are 10, 30, and 20
- **THEN** the ranking SHALL order them as 30, 20, 10

### Requirement: Budget execution and projection
The system SHALL calculate budgeted and actual monthly series, total execution, accumulated deviation, and latest-month deviation. Actual SHALL be reconstructed from managerial expense groups whose group name matches the budget group, and budget SHALL use the non-negative monthly budget slot. The projection SHALL accept an injected reference date and cutoff date and SHALL NOT read the current clock.

#### Scenario: Execution and deviation
- **WHEN** actual is 120 and budget is 100 over the range
- **THEN** execution SHALL be 1.2 and accumulated deviation SHALL be 20

#### Scenario: Projection uses the observed pace
- **WHEN** the current month has actual 40 at an elapsed cutoff of 10 days in a 30-day month
- **THEN** the projected closing value SHALL be 120

#### Scenario: Projection falls back to the closed-month average
- **WHEN** the current month has no actual movement but closed months have a positive average
- **THEN** the projected closing value SHALL equal that closed-month average

### Requirement: Delinquency aggregation
The system SHALL build monthly delinquency series and creditor aggregates over a selected range. A month SHALL have data only when it has records and positive deposited volume; otherwise its deposited, returned, and rate SHALL be null. A creditor SHALL aggregate deposited, returned, months with returns, and rate. A creditor SHALL be recurring when it has returns in three or more months of the selected range.

#### Scenario: Empty month is null
- **WHEN** a selected month has no records or zero deposited volume
- **THEN** its deposited, returned, and rate SHALL be null and it SHALL be marked without data

#### Scenario: Creditor aggregation
- **WHEN** a creditor has returns in three selected months
- **THEN** `monthsWithReturns` SHALL be 3 and the creditor SHALL be classified as recurring

### Requirement: Pricing selection and totals
The system SHALL apply the fixed pricing allowlists. Labor SHALL include only `Despesas com Pessoal` categories in the labor allowlist. Other groups SHALL include only allowlisted categories and SHALL exclude `Despesas com Pessoal`. Period totals and averages SHALL be computed over the selected range and month count.

#### Scenario: Non-allowlisted category is excluded
- **WHEN** a category is not present in the labor or other allowlist
- **THEN** it SHALL NOT contribute to pricing totals

#### Scenario: Personal expenses are not other
- **WHEN** a category belongs to `Despesas com Pessoal`
- **THEN** it SHALL NOT be included in the "other" pricing groups

#### Scenario: Period average uses the month count
- **WHEN** the selected period has 3 months and labor total is 300
- **THEN** the labor average SHALL be 100

### Requirement: Debt managerial monthly series
The system SHALL build a monthly series with revenue, managerial expenses, investments, revolving debt, loan principal, loan interest, debt service, generation before investments, investment pressure, investment coverage, generation before debt, debt pressure, and debt coverage. Debt service SHALL equal revolving debt plus loan principal plus loan interest only. Rows SHALL be produced for all twelve months.

#### Scenario: Debt service composition
- **WHEN** a month has revolving debt 30, loan principal 20, loan interest 10, and other financial expenses 5
- **THEN** debt service SHALL be 60 and the other financial expenses SHALL NOT be added to it

#### Scenario: Pressure and coverage use revenue and generation
- **WHEN** a month has revenue 1000, debt service 50, and generation before debt 80
- **THEN** debt pressure SHALL be 0.05 and debt coverage SHALL be 1.6

#### Scenario: No revenue produces null ratios
- **WHEN** a month has revenue 0
- **THEN** debt pressure and coverage SHALL be null
