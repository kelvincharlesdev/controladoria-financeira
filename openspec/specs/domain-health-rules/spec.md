# domain-health-rules Specification

## Purpose
TBD - created by syncing change migrate-core-domain. Update Purpose after archive.
## Requirements
### Requirement: Indicator target status
The system SHALL classify an indicator value against its target range using the legacy thresholds. A value inside `[min, max]` SHALL be `good` with label `Na meta`. A value below `min` SHALL be `warning` when the relative gap is at most 12% and `critical` when it is greater than 12%. A value above `max` SHALL be `good` when the relative excess is at most 25% and `warning` when it is greater than 25%.

#### Scenario: Value inside the range
- **WHEN** an indicator has min 2.5, max 3.2, and value 3.0
- **THEN** the status SHALL be `good` with label `Na meta`

#### Scenario: Value far below the minimum
- **WHEN** an indicator has min 2.5 and value 2.0
- **THEN** the relative gap SHALL be 0.20 and the status SHALL be `critical` with label `Abaixo da meta`

#### Scenario: Value slightly below the minimum
- **WHEN** an indicator has min 2.5 and value 2.4
- **THEN** the relative gap SHALL be 0.04 and the status SHALL be `warning` with label `Próximo do mínimo`

#### Scenario: Value far above the maximum
- **WHEN** an indicator has max 3.2 and value 4.2
- **THEN** the relative excess SHALL be greater than 0.25 and the status SHALL be `warning` with label `Acima da faixa`

### Requirement: Indicator history and snapshots
The system SHALL normalize indicator history to date-sorted valid points, group them into monthly points, and derive snapshots. When explicit history is absent, the system SHALL fall back to the twelve monthly values, using the last day of each month as the point date. A snapshot SHALL include the latest and previous history values, the latest and previous monthly points, weekly and monthly percentage changes, target status, and weekly trend.

#### Scenario: History is sorted by date
- **WHEN** indicator history points are provided out of order
- **THEN** the normalized history SHALL be ordered from earliest to latest

#### Scenario: Monthly point uses the last measurement
- **WHEN** a month has multiple history points
- **THEN** the monthly point close SHALL be the value of the last point in that month and the average SHALL be the mean of that month's points

#### Scenario: Fallback uses month-end dates
- **WHEN** an indicator has values but no explicit history
- **THEN** each non-null value SHALL produce a point dated at the last day of its month in 2026

#### Scenario: Empty indicator is reported as missing
- **WHEN** an indicator has no valid history and no valid values
- **THEN** its snapshot latest SHALL be null and status SHALL be `warning` with label `Sem dado`

### Requirement: Indicator change and trend
The system SHALL compute percentage change as `(current − previous) ÷ |previous|` and SHALL return null when the previous value is missing or zero. Trend SHALL compare distance to the target range and SHALL return the legacy labels and keys.

#### Scenario: Percentage change with previous value
- **WHEN** current is 120 and previous is 100
- **THEN** the percentage change SHALL be 0.2

#### Scenario: Percentage change without previous value
- **WHEN** previous is 0 or missing
- **THEN** the percentage change SHALL be null

#### Scenario: Trend that improves toward the target
- **WHEN** the current distance to target is smaller than the previous distance
- **THEN** the trend SHALL be `good` with label `Melhora`

### Requirement: Solvency normalization
The system SHALL normalize the solvency indicator so that a ratio with absolute value up to 10 becomes a percentage by multiplying by 100, while a larger value SHALL be returned unchanged. Non-finite values SHALL return null.

#### Scenario: Ratio is converted to percentage
- **WHEN** the solvency value is 1.6
- **THEN** the normalized value SHALL be 160

#### Scenario: Percentage is preserved
- **WHEN** the solvency value is 160
- **THEN** the normalized value SHALL remain 160

#### Scenario: Missing value stays null
- **WHEN** the solvency value is null or not finite
- **THEN** the normalized value SHALL be null

### Requirement: Delinquency risk classification
The system SHALL classify delinquency risk by rate: greater than 5% is `critical` with label `Crítico`, greater than 3% up to 5% is `warning` with label `Atenção`, and 3% or less is `good` with label `Controlado`.

#### Scenario: Rate above five percent
- **WHEN** a rate is 0.06
- **THEN** the risk SHALL be `critical` with label `Crítico`

#### Scenario: Rate between three and five percent
- **WHEN** a rate is 0.04
- **THEN** the risk SHALL be `warning` with label `Atenção`

#### Scenario: Rate at or below three percent
- **WHEN** a rate is 0.03
- **THEN** the risk SHALL be `good` with label `Controlado`

### Requirement: Debt health and new-debt eligibility
The system SHALL evaluate debt health using consolidated closed months. The debt SHALL be healthy only when consolidated pressure is at most 5% and consolidated coverage is at least 1.20x. A month with coverage below 1.00x SHALL be a weak month. A new debt SHALL be eligible only when the debt is healthy and there are no weak months. The evaluation SHALL be deterministic and SHALL accept closed months and a reference month as inputs.

#### Scenario: Healthy debt with no weak months
- **WHEN** consolidated pressure is 0.04, consolidated coverage is 1.6, and no month has coverage below 1.00x
- **THEN** the debt SHALL be healthy and a new debt SHALL be eligible

#### Scenario: Pressure above the limit
- **WHEN** consolidated pressure is 0.17 and coverage is 1.64
- **THEN** the debt SHALL NOT be healthy and a new debt SHALL NOT be eligible

#### Scenario: Weak month blocks new debt
- **WHEN** consolidated pressure is 0.04, coverage is 1.6, and one month has coverage 0.9
- **THEN** the debt SHALL be healthy but a new debt SHALL NOT be eligible
