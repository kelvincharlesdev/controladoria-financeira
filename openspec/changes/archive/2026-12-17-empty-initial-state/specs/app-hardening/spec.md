## MODIFIED Requirements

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
