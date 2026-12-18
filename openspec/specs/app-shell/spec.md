# app-shell Specification

## Purpose
TBD - created by syncing change migrate-app-shell. Update Purpose after archive.
## Requirements
### Requirement: Seven tab targets
The shell SHALL expose exactly seven tab targets in the legacy order and labels: Início, Inadimplência, Faturamento x Despesas, Orçamento x Realizado, Indicadores, Gestão do Endividamento, and Precificação. Each target SHALL have a stable key matching the legacy `data-page` value (`home`, `cheques`, `despesas`, `orcamento`, `indicadores`, `endividamento`, `precificacao`).

#### Scenario: All seven targets are present
- **WHEN** the shell renders
- **THEN** the navigation SHALL show the seven labels in the legacy order

#### Scenario: Stable keys map to screens
- **WHEN** a tab target is activated
- **THEN** its stable key SHALL select the corresponding page area without changing the URL route

#### Scenario: No extra screens are added
- **WHEN** the navigation is inspected
- **THEN** it SHALL contain exactly seven targets and no login, settings, or extra page

### Requirement: Active tab switching
The shell SHALL keep one tab active at a time. Activating a target SHALL update the active navigation state and show only that target's page area, preserving the header and navigation.

#### Scenario: Activating a tab
- **WHEN** the user activates Faturamento x Despesas
- **THEN** that target SHALL be marked active and its page area SHALL be shown while the others are hidden

#### Scenario: Header persists across tabs
- **WHEN** the active tab changes
- **THEN** the top bar and navigation SHALL remain rendered

#### Scenario: Single active target
- **WHEN** any tab is active
- **THEN** exactly one navigation target SHALL carry the active state

### Requirement: Placeholder page areas
Screens delivered in later roadmap changes SHALL render a placeholder in this change. Placeholders SHALL be pt-BR, identify the screen, and SHALL NOT present invented financial figures or duplicate later page calculations.

#### Scenario: Unimplemented screen shows placeholder
- **WHEN** a target whose page is delivered later is opened
- **THEN** a pt-BR placeholder SHALL identify the screen and indicate that its analysis is not yet available

#### Scenario: No fabricated values
- **WHEN** a placeholder is rendered
- **THEN** it SHALL NOT display fabricated KPIs, charts, or financial totals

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

### Requirement: Accessible navigation
The shell SHALL expose navigation as a labeled landmark with real buttons, mark the active target with `aria-current="page"`, and remain keyboard operable. The document SHALL declare pt-BR and the app title SHALL remain "Controladoria Financeira 2026".

#### Scenario: Navigation landmark
- **WHEN** the shell renders
- **THEN** the navigation SHALL be a landmark with an accessible pt-BR label and its targets SHALL be buttons

#### Scenario: Active target is announced
- **WHEN** a target is active
- **THEN** that target SHALL expose `aria-current="page"`

#### Scenario: Keyboard operation
- **WHEN** the user navigates the top-level controls with the keyboard
- **THEN** every target SHALL be focusable and activatable

### Requirement: Skip link and main focus target

The shell SHALL render a skip link as its first focusable element. The link SHALL be visually hidden until focused, SHALL target the main content landmark, and SHALL move focus to that landmark when activated. The main landmark SHALL have the stable identifier `main-content` and SHALL be a programmatic focus target. The skip link SHALL use pt-BR text.

#### Scenario: Skip link is first in the tab order
- **WHEN** the user presses Tab from the start of the document
- **THEN** the skip link receives focus before the header actions and navigation

#### Scenario: Skip link moves focus to main
- **WHEN** the user activates the skip link
- **THEN** focus moves to the main content landmark
- **AND** the main landmark is the element with identifier `main-content`

#### Scenario: Skip link is visible on focus
- **WHEN** the skip link has keyboard focus
- **THEN** it is visible rather than visually hidden

### Requirement: Active screen announcement

The shell SHALL announce the newly active screen when the active tab changes, using an `aria-live="polite"` status region. The announcement SHALL use the active tab's pt-BR title and SHALL NOT move focus away from the navigation control that was activated. The shell SHALL continue to mark exactly one target with `aria-current="page"`.

#### Scenario: Tab change is announced
- **WHEN** the user activates a different tab
- **THEN** a polite live region announces that screen's pt-BR title
- **AND** keyboard focus remains on the activated navigation control

#### Scenario: Single active target remains
- **WHEN** any screen is active
- **THEN** exactly one navigation target exposes `aria-current="page"`

### Requirement: Consistent keyboard focus visibility

Interactive controls in the shell and screens SHALL expose a visible focus indicator when focused through the keyboard. The indicator SHALL be provided by a shared base style so navigation buttons, selects, inputs, and action buttons are consistently visible.

#### Scenario: Navigation focus is visible
- **WHEN** a navigation target receives keyboard focus
- **THEN** a visible focus indicator is drawn around it

#### Scenario: Filter focus is visible
- **WHEN** a month or group filter receives keyboard focus
- **THEN** a visible focus indicator is drawn around it

#### Scenario: Mouse focus is not forced
- **WHEN** a control is clicked with a pointing device rather than focused through the keyboard
- **THEN** the keyboard focus ring is not required to be displayed
