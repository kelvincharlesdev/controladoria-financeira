## REMOVED Requirements

### Requirement: Seed-backed shell data
**Reason**: The shell must read data through the provider and hooks without showing synthetic demo values when no valid saved payload exists.
**Migration**: Use the empty-aware shell requirement below; the provider starts with `EMPTY_APP_DATA` and restores any valid saved payload through the existing hooks.

## ADDED Requirements

### Requirement: Empty-aware shell data
The shell SHALL read its data through the provider and hooks. When `isEmptyAppData` reports the current data empty, the shell SHALL render a shared pt-BR onboarding panel in the main landmark instead of a financial screen. It SHALL NOT import domain or import engines directly or read `localStorage` in presentational components.

#### Scenario: Fresh browser renders onboarding empty state
- **WHEN** no valid saved payload is available
- **THEN** the main landmark SHALL show a pt-BR empty-state panel explaining that no base is imported and that data stays in this browser
- **AND** the panel SHALL offer a primary "Importar planilhas" action
- **AND** no financial screen, KPI, chart, or table SHALL be rendered

#### Scenario: Shell reads through hooks
- **WHEN** the shell needs application data
- **THEN** it SHALL consume provider hooks rather than `localStorage` or core domain modules

#### Scenario: Selecting tabs while empty stays empty
- **WHEN** the user selects a different navigation tab while data is empty
- **THEN** the active tab state and screen announcement SHALL update
- **AND** the main landmark SHALL keep the shared empty-state panel without fabricated KPIs or charts

#### Scenario: Imported data replaces the empty state
- **WHEN** a successful import replaces the provider data
- **THEN** the main landmark SHALL render the active screen with the imported data
- **AND** the base summary SHALL be visible again

#### Scenario: Boundary policy holds
- **WHEN** the shell, components, state, and hooks are linted
- **THEN** no boundary violation SHALL be reported for the allowed layer directions

## MODIFIED Requirements

### Requirement: Active base summary
The shell SHALL display a pt-BR base summary derived from `dataQuality`: source file names, import timestamp, the last active month, and the warning count, using the existing formatting helpers. It SHALL handle missing metadata with the legacy fallback wording instead of rendering blanks. The base summary SHALL NOT be rendered while the app is empty.

#### Scenario: Base summary from data quality
- **WHEN** data quality has a source, import time, active months, and warnings
- **THEN** the summary SHALL show the source, formatted update time, last active month, and warning count

#### Scenario: Missing metadata falls back
- **WHEN** the import time or source is unavailable in populated data
- **THEN** the summary SHALL use the legacy fallback wording instead of `undefined` or a blank value

#### Scenario: Empty state hides the summary
- **WHEN** the app is showing the empty onboarding state
- **THEN** the base summary SHALL NOT be rendered
