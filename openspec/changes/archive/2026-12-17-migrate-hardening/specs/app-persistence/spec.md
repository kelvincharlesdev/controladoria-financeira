## ADDED Requirements

### Requirement: Persistence write-failure warning

When a write to `localStorage` fails after hydration, the application SHALL continue operating with the current in-memory data and SHALL expose a non-blocking pt-BR warning that recent changes may not be saved. The warning SHALL be dismissible, SHALL be shown at most once per session unless the failure clears and recurs, and SHALL NOT change the storage key, envelope shape, or restore behavior.

#### Scenario: Failed write warns without crashing
- **WHEN** `persistAppData` returns `false` after hydration
- **THEN** the app continues rendering the current data
- **AND** a dismissible pt-BR warning states that changes may not be saved

#### Scenario: Warning can be dismissed
- **WHEN** the user dismisses the persistence warning
- **THEN** the warning is removed without affecting the current data

#### Scenario: Existing storage contract is unchanged
- **WHEN** data is persisted successfully
- **THEN** it is written under the existing v12 key with the existing envelope shape
- **AND** no new persisted fields are introduced
