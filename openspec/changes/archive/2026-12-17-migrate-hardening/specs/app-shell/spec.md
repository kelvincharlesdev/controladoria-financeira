## ADDED Requirements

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
