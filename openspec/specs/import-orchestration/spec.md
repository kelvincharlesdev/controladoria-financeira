# import-orchestration Specification

## Purpose
TBD - created by syncing change migrate-core-import. Update Purpose after archive.
## Requirements
### Requirement: All-or-nothing import
The system SHALL parse every supplied workbook, merge the results, validate the merged data, and only then apply it. When parsing or validation produces any error, the system SHALL return `{ ok: false, errors }` and SHALL NOT expose partially merged data for application. Warnings alone SHALL NOT block a successful import.

#### Scenario: Success returns merged data and warnings
- **WHEN** all workbooks parse and the merged data passes validation
- **THEN** the result SHALL be `{ ok: true, data, warnings }` with deduplicated warnings

#### Scenario: One failing workbook blocks the import
- **WHEN** any workbook fails to parse
- **THEN** the result SHALL be `{ ok: false, errors }` and no data SHALL be returned for application

#### Scenario: Validation failure blocks the import
- **WHEN** the merged data misses a required structure
- **THEN** the result SHALL be `{ ok: false, errors }` and the caller SHALL keep its previous data

### Requirement: Minimum structure validation
The system SHALL require non-empty expense groups, budget groups, reconstructed budget actual groups, indicators, delinquency, and revenue totals. It SHALL also reject malformed budget-actual category labels and duplicate normalized budget keys in either budget or reconstructed actual groups.

#### Scenario: Missing expense data fails
- **WHEN** the merged data has no expense groups
- **THEN** validation SHALL report an error naming the expense source

#### Scenario: Duplicate normalized budget keys fail
- **WHEN** two budget groups normalize to the same key
- **THEN** validation SHALL report a duplicate-group error

#### Scenario: Malformed category label fails
- **WHEN** a reconstructed actual group has a label that is empty, numeric-only, or `DRE`/`Categoria`
- **THEN** validation SHALL report an invalid-label error

### Requirement: Consistency warnings
The system SHALL produce cross-sheet warnings without blocking a valid import: revenue total versus channel sum beyond `max(1, |total| × 0.001)`, target total versus mapped channel targets by the same tolerance, expense months lacking revenue, delinquency, or indicator data, and an indicator history change of at least 80% or a drop to zero. Warnings SHALL be deduplicated and SHALL preserve the legacy pt-BR phrasing.

#### Scenario: Revenue reconciliation drift warns
- **WHEN** a month's explicit revenue total differs from its channel sum beyond tolerance
- **THEN** a warning SHALL state that the total was kept as reference and report the difference

#### Scenario: Expense month without revenue warns
- **WHEN** a month has expense movement but no revenue movement
- **THEN** a warning SHALL state that the month has expenses but no revenue

#### Scenario: Atypical indicator change warns
- **WHEN** consecutive indicator history values change by at least 80% or the current value is zero
- **THEN** a warning SHALL name the indicator and date

### Requirement: Import and audit metadata
On a successful import the system SHALL derive deterministic import metadata: the source file names, the import timestamp supplied by the caller, the base cutoff date from filenames matching `YYYYMMDD` (falling back to the supplied import time), the deduplicated warnings, and an audit block with the expense source, expense and budget row counts, budget structure, revenue months, revenue channels, indicator last date, and revenue layout.

#### Scenario: Filename date sets the cutoff
- **WHEN** an input filename contains `20260115`
- **THEN** `baseCutoffDate` SHALL be `2026-01-15`

#### Scenario: No filename date falls back to import time
- **WHEN** no filename contains a date
- **THEN** `baseCutoffDate` SHALL be derived from the supplied import time

#### Scenario: Audit captures revenue layout
- **WHEN** revenue is parsed with the v22+ layout
- **THEN** the audit `revenueLayout` SHALL record that layout

### Requirement: Active month recalculation
The system SHALL recalculate active months after a successful import. A month SHALL be active only when it has a non-zero actual expense value or a non-zero revenue total. Budget, targets, indicators, and delinquency SHALL NOT unlock a month. The active list SHALL be the calendar prefix from January through the last active month and SHALL contain at least January when nothing is active.

#### Scenario: Expense unlocks a month
- **WHEN** March has a non-zero actual expense and no revenue
- **THEN** the active months SHALL extend through March

#### Scenario: Budget alone does not unlock
- **WHEN** April has budget values but no actual expense or revenue movement
- **THEN** April SHALL NOT be active

#### Scenario: Empty data keeps January
- **WHEN** no month has actual expense or revenue movement
- **THEN** the active months SHALL be `["Janeiro"]`

#### Scenario: Last active month wins
- **WHEN** February and June have movement but March through May do not
- **THEN** the active months SHALL be January through June
