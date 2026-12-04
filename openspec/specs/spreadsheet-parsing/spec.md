# spreadsheet-parsing Specification

## Purpose
TBD - created by syncing change migrate-core-import. Update Purpose after archive.
## Requirements
### Requirement: Pure workbook parsing

The import slice SHALL parse workbook bytes without reading files, the DOM, the clock, or host globals. A caller SHALL supply one or more `{ name, data }` inputs where `data` is an already-read `ArrayBuffer` or `Uint8Array`; the parser SHALL return plain data plus diagnostics. Parsing SHALL use the pinned SheetJS 0.20.3 package and SHALL NOT mutate its inputs.

#### Scenario: Bytes are parsed without browser APIs

- **WHEN** a caller passes workbook bytes read outside the core layer
- **THEN** parsing SHALL succeed without using `FileReader`, `fs`, `window`, `document`, or `new Date()` for "now"

#### Scenario: Inputs are not mutated

- **WHEN** the same workbook bytes are parsed twice
- **THEN** both runs SHALL produce equal results and the input arrays SHALL be unchanged

### Requirement: Fuzzy sheet matching

The system SHALL locate a sheet by comparing a normalized key of the expected name and each sheet name. Normalization SHALL be accent-, case-, and punctuation-insensitive and SHALL drop Portuguese connective words (`de`, `da`, `do`, `das`, `dos`). An exact key match SHALL win; otherwise an inclusion match in either direction SHALL be accepted. No match SHALL return `null`.

#### Scenario: Exact normalized match

- **WHEN** the workbook has a sheet named `SOMA POR CATEGORIA` and the expected name is `Soma por categoria`
- **THEN** `findSheet` SHALL return that sheet

#### Scenario: Punctuation and connectives are ignored

- **WHEN** the workbook has a sheet named `Soma por Categoria` and the expected name is `Soma por categoria`
- **THEN** `findSheet` SHALL return that sheet

#### Scenario: Cosmetic differences still match

- **WHEN** a sheet name differs only by accents, case, punctuation, or connectives such as `Gestao de Endividamento` versus `Gestão de Endividamento`
- **THEN** `findSheet` SHALL return the matching sheet

#### Scenario: No compatible sheet

- **WHEN** no sheet name matches the expected key
- **THEN** `findSheet` SHALL return `null` and the parser SHALL record a warning instead of throwing

### Requirement: 2026 month detection

The system SHALL resolve a cell to a zero-based 2026 month index from a `Date`, an Excel serial number, an ISO date, a Brazilian `dd/mm/yyyy` date, a full Portuguese month name, or a short month token with an optional `/` or `-` suffix. Any other value, or a date in a different year, SHALL resolve to `-1`. Full Portuguese month names SHALL be compared without accents or dots.

#### Scenario: Serial date resolves to its month

- **WHEN** a cell contains the serial `46143`
- **THEN** the resolved month SHALL be May (index 4)

#### Scenario: Date and text forms resolve

- **WHEN** a cell contains a 2026 `Date`, `2026-03-15`, `15/03/2026`, `Março`, or `mar/26`
- **THEN** each SHALL resolve to March (index 2)

#### Scenario: Out-of-year values are ignored

- **WHEN** a cell contains a 2025 date or unrecognized text
- **THEN** the resolved index SHALL be `-1`

### Requirement: Creditor canonicalization and consolidation

Delinquency creditor names SHALL be canonicalized by trimming, collapsing whitespace, and applying the legacy alias table before aggregation. Rows that share a canonical name SHALL be consolidated by summing `deposited` and `returned`. Rows whose canonical name is empty, `Total`, or otherwise not a creditor SHALL not be emitted.

#### Scenario: Alias maps to the canonical name

- **WHEN** a creditor row is named with a configured alias such as `fornecedor alfa`
- **THEN** it SHALL be emitted under the alias target supplied by the caller (or the synthetic default)

#### Scenario: Duplicate names are summed

- **WHEN** two rows share a canonical creditor name with deposited `10` and `5`
- **THEN** the consolidated creditor SHALL have deposited `15`

### Requirement: Delinquency parsing

The system SHALL parse delinquency from `GERAL 2026` or, when absent, `% de Inadimpencias`. A month block SHALL be detected when a month cell is followed by a header row `Credor | Depositado | Devolvido` at the same column. Creditor rows SHALL be read until a `Total` row or the first blank row after at least one creditor. Rows with both deposited and returned equal to zero SHALL be skipped. The result SHALL contain one entry per month, sorted chronologically, with object creditors `{ name, deposited, returned }`.

#### Scenario: Month block is parsed

- **WHEN** a month header is followed by the creditor header and creditor rows
- **THEN** the parser SHALL emit that month with its consolidated creditors

#### Scenario: Duplicate month blocks keep the first

- **WHEN** two blocks resolve to the same month
- **THEN** the first block SHALL be kept and later duplicates SHALL be ignored

#### Scenario: Zero-movement rows are dropped

- **WHEN** a creditor row has deposited `0` and returned `0`
- **THEN** it SHALL not appear in the month's creditors

### Requirement: Revenue parsing with dynamic channels

The system SHALL parse revenue from `Faturamento por Canal de Venda`. When two or more header rows contain `Mês` followed by `Total`, the parser SHALL use the v22+ two-block layout: the first block is actual revenue and a later block is targets. Channels SHALL be read dynamically from the columns between `Mês` and `Total` and matched to target columns by normalized name. For each month, revenue SHALL be the explicit `Total` when non-zero, otherwise the sum of channel values; the target SHALL be null when no target row exists for that month. Channels SHALL be emitted with per-month `{ month, revenue, target }`.

#### Scenario: Dynamic channels are absorbed

- **WHEN** the actual block contains an extra channel column between `Mês` and `Total`
- **THEN** the channel SHALL appear in the output without a code change

#### Scenario: Explicit total wins over channel sum

- **WHEN** a month row has a non-zero `Total` that differs from the channel sum
- **THEN** revenue SHALL use the explicit `Total` and a reconciliation entry SHALL record the difference

#### Scenario: Missing target month is null

- **WHEN** a month has actual revenue but no target row
- **THEN** the month target SHALL be `null` and `hasTargets` SHALL reflect whether any target exists

#### Scenario: Legacy layout fallback

- **WHEN** the two-block layout is absent
- **THEN** the parser SHALL fall back to the legacy monthly-block layout with the legacy channel alias mapping

### Requirement: Expense, budget, and indicator parsing

The system SHALL parse `Soma por categoria` into expense groups and reconstructed budget actual groups, `Orçamentos` into budget groups, and `Indicadores` into indicator values and history. The sheet `Total` row SHALL be ignored and totals SHALL be reconstructed from category rows. Invalid category labels SHALL be counted as a warning. Budget groups SHALL read months from the header and the annual budget from column N. Indicators SHALL match the five legacy definitions by normalized source name and SHALL keep only 2026 measurements at or before the supplied cutoff.

#### Scenario: Total row is ignored

- **WHEN** the `Soma por categoria` sheet has a total row that disagrees with the category rows
- **THEN** the reconstructed totals SHALL come from category rows and a warning SHALL describe the difference

#### Scenario: Budget annual column

- **WHEN** a budget row has values in month columns and column N
- **THEN** the budget group SHALL contain twelve monthly values and the annual budget from column N

#### Scenario: Indicator matching

- **WHEN** the `Indicadores` sheet has rows for liquidity and solvency indicators
- **THEN** the parser SHALL emit the matched indicators with twelve-slot values and dated history, ignoring future or out-of-year measurements

### Requirement: Debt parsing generalized to N institutions

The system SHALL parse debt from `Gestão de Endividamento`, requiring Santander in column B and reading N institution names from column B up to the column whose header contains `Total`. The legacy 6-institution layout SHALL be a valid N=6 case. Each month row SHALL read institution values and the total; the parser SHALL reject a month when `|total − sum(values)| > 1`. Months SHALL be sorted chronologically and formatted as `YYYY-MM`.

#### Scenario: Five-plus layout is accepted

- **WHEN** the debt sheet has five institutions and a `Total` column
- **THEN** the parser SHALL emit five values per month and validate against that total

#### Scenario: Legacy six-plus layout still parses

- **WHEN** the derived 6+H fixture is parsed
- **THEN** the result SHALL match the legacy 6+H capture within tolerance

#### Scenario: Inconsistent total is rejected

- **WHEN** a month total differs from the sum of institution values by more than 1
- **THEN** parsing SHALL fail with a diagnostic naming the month

#### Scenario: Missing header is rejected

- **WHEN** no header row contains Santander in column B
- **THEN** parsing SHALL fail with a diagnostic instead of returning partial data

### Requirement: Parser diagnostics

Every parser SHALL return structured diagnostics with a stable code, a human-readable pt-BR message, and the optional sheet and row. Missing optional sheets SHALL produce warnings; malformed required structures SHALL produce errors. Diagnostics SHALL be deduplicated before being returned.

#### Scenario: Missing optional sheet warns

- **WHEN** an optional sheet such as `Indicadores` is absent
- **THEN** a warning SHALL be emitted and parsing of the other sheets SHALL continue

#### Scenario: Malformed required structure errors

- **WHEN** a required sheet is present but has no valid rows
- **THEN** an error diagnostic SHALL be emitted
