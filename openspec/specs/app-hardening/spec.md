# app-hardening Specification

## Purpose
TBD - created by syncing change migrate-hardening. Update Purpose after archive.
## Requirements
### Requirement: Recoverable screen rendering

A failure while rendering a screen SHALL NOT leave the application blank. The shell SHALL keep the top bar, navigation, and (when a base is populated) the base summary visible, and the fallback SHALL offer a retry action that remounts the active screen with the current provider data. A failure outside the page area SHALL render a pt-BR route-level error state with a reload action. Recovery SHALL NOT reset, replace, or delete persisted application data.

#### Scenario: A screen render error is contained
- **WHEN** the active screen throws during render
- **THEN** the top bar, navigation, and populated base summary remain rendered
- **AND** a pt-BR fallback with a retry action is shown inside the page area
- **AND** the navigation remains usable so another screen can be selected

#### Scenario: Retry remounts without data loss
- **WHEN** the user activates the fallback retry action
- **THEN** the active screen is rendered again using the current provider data
- **AND** no persistence write, data reset, or storage deletion is performed by the recovery

#### Scenario: Shell-level failure fallback
- **WHEN** the shell or route segment fails outside the page boundary
- **THEN** a pt-BR error state with a reload action is rendered instead of a blank page

### Requirement: Chart runtime resilience

Every chart SHALL load through a single shared client-side chart runtime. When the runtime cannot load or a chart cannot be constructed, the chart area SHALL show a pt-BR status message instead of an unexplained blank canvas, and the failure SHALL NOT throw or block the rest of the screen. The accessible chart name and summary SHALL remain available in both success and failure states.

#### Scenario: Chart loads through the shared runtime
- **WHEN** a chart renders on the client
- **THEN** it is constructed through the shared runtime with the chart's labels, series, axes, and accessible name
- **AND** only one chart instance exists for the current configuration

#### Scenario: Chart failure is explained
- **WHEN** the chart runtime cannot load or chart construction fails
- **THEN** a pt-BR status message is rendered in the chart area
- **AND** the accessible chart name and summary remain present
- **AND** the surrounding screen remains interactive

#### Scenario: Configuration changes replace the chart
- **WHEN** a chart's data or configuration changes
- **THEN** the previous chart instance is destroyed before a new one is created
- **AND** no duplicate canvases or stale chart instances remain

### Requirement: Chart motion preference

Charts SHALL respect the user's reduced-motion preference. When `prefers-reduced-motion: reduce` is active, charts SHALL render without animation; otherwise the existing animated behavior SHALL be preserved.

#### Scenario: Reduced motion disables animation
- **WHEN** the client reports `prefers-reduced-motion: reduce`
- **THEN** the chart is created with animation disabled

#### Scenario: Default motion is unchanged
- **WHEN** reduced motion is not requested or cannot be detected
- **THEN** the chart keeps the existing animated behavior

### Requirement: Chart engine bundle isolation

Chart.js SHALL remain out of the initial route chunk and SHALL be imported statically only inside the chart canvas module, where it SHALL be loaded dynamically. SheetJS SHALL remain behind the dynamically imported import engine and SHALL NOT be reachable from the initial route chunk. Static imports of these engines outside their allowed modules SHALL fail lint.

#### Scenario: Static engine import outside its module fails lint
- **WHEN** a file outside the chart canvas module statically imports Chart.js
- **THEN** lint SHALL report an error
- **WHEN** a file outside the spreadsheet import module statically imports SheetJS
- **THEN** lint SHALL report an error

#### Scenario: Allowed dynamic loading passes lint
- **WHEN** the chart canvas dynamically imports the chart runtime and the import panel dynamically imports the import engine
- **THEN** lint SHALL pass

#### Scenario: Static export still succeeds
- **WHEN** the app is built for static export
- **THEN** the build SHALL succeed with no server runtime and without bundling private or real data

### Requirement: Manual parity verification record

The repository SHALL include a manual parity checklist covering the seven screens (Início, Inadimplência, Faturamento×Despesas, Orçamento×Realizado, Indicadores, Endividamento, Precificação) plus import, persistence, keyboard/focus, reduced motion, and responsive behavior. The checklist SHALL record results and a review date and SHALL use synthetic examples only.

#### Scenario: Checklist covers every screen
- **WHEN** the manual parity checklist is opened
- **THEN** it lists all seven screens with their legacy labels and a verification item for each

#### Scenario: Checklist is privacy-safe
- **WHEN** the checklist is inspected
- **THEN** it contains no real creditor, channel, institution, workbook file name, or financial amount

#### Scenario: Results are recorded
- **WHEN** the hardening change is ready for review
- **THEN** every checklist item has a recorded result and review date

### Requirement: Hardening preserves existing parity

Hardening SHALL be additive to the migrated behavior. Calculations, thresholds, labels, warnings, empty states, and Intl formatting SHALL remain unchanged, and the only new user-facing text SHALL be pt-BR fallbacks, warnings, and accessibility affordances introduced by hardening.

#### Scenario: Existing parity suites stay green
- **WHEN** the unit, golden, state, block, container, and shell suites run
- **THEN** they SHALL pass without changes to their expected financial values or legacy copy

#### Scenario: No financial content changes
- **WHEN** the hardening diff is reviewed
- **THEN** it SHALL NOT change calculation inputs, formulas, thresholds, or page financial labels
