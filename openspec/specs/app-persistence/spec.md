# app-persistence Specification

## Purpose
TBD - created by syncing change migrate-app-shell. Update Purpose after archive.
## Requirements
### Requirement: AppData contract
The system SHALL define an `AppData` Zod schema in `src/types/` composed from the existing domain contracts, containing `revenue`, `delinquency`, `expenseGroups`, `budgetGroups`, `indicators`, `dataQuality`, and optional `debtProjection`. It SHALL derive its TypeScript type with `z.infer` and SHALL live in the leaf contract layer.

#### Scenario: Valid AppData parses
- **WHEN** a payload with revenue, delinquency, expense groups, budget groups, indicators, and data quality is parsed by the `AppData` schema
- **THEN** parsing SHALL succeed and the inferred type SHALL be usable without casts

#### Scenario: Month-indexed slots are enforced
- **WHEN** an expense group `actual`, a budget group `actual` or `budget`, or an indicator `values` array has fewer or more than twelve slots
- **THEN** the `AppData` schema SHALL reject the payload

#### Scenario: Debt projection is optional
- **WHEN** `debtProjection` is absent
- **THEN** parsing SHALL still succeed, and when present it SHALL be validated by the debt projection schema

#### Scenario: Contracts stay in the leaf layer
- **WHEN** the `AppData` module is linted
- **THEN** it SHALL NOT import app, container, block, component, state, hook, or core modules and SHALL NOT define the storage key, envelope, or seed

### Requirement: Synthetic fallback seed
The system SHALL provide a committed seed payload shaped as `AppData` with clearly synthetic values, all twelve month slots, and a `dataQuality.importedAt` timestamp. The real legacy `DEMO_DATA` SHALL NOT be copied into committed source.

#### Scenario: Seed parses as AppData
- **WHEN** the seed payload is parsed by the `AppData` schema
- **THEN** parsing SHALL succeed and it SHALL provide the initial data when no saved payload is usable

#### Scenario: Seed is privacy-safe
- **WHEN** the committed seed source is inspected
- **THEN** it SHALL contain only synthetic amounts and names, and no real creditor, channel, or workbook data

#### Scenario: Seed importedAt anchors newer-wins
- **WHEN** the seed is inspected
- **THEN** `dataQuality.importedAt` SHALL be a valid ISO timestamp used as the embedded reference time

### Requirement: Versioned persistence envelope
The system SHALL persist data under `controladoria-financeira-2026-v12` as `{ savedAt, sourceImportedAt, data }`, where `savedAt` comes from an injected clock and `sourceImportedAt` is `dataQuality.importedAt` or null. Encoding and decoding SHALL be pure functions that receive and return strings or plain objects.

#### Scenario: Save writes the envelope
- **WHEN** data is persisted at a supplied time
- **THEN** the stored JSON SHALL contain `savedAt`, `sourceImportedAt`, and the complete `data` payload

#### Scenario: Round-trip restores data
- **WHEN** a payload written under the v12 key is read back
- **THEN** decoding SHALL return data equivalent to the saved payload

#### Scenario: Storage failure is contained
- **WHEN** reading or writing storage throws or is unavailable
- **THEN** the system SHALL fall back to the current or seed data and SHALL NOT crash the app

### Requirement: Restore validation
On restore the system SHALL parse the stored envelope and validate `data` with the `AppData` schema. An absent, unreadable, malformed, or invalid payload SHALL fall back to the seed and SHALL NOT be trusted just because it exists in storage.

#### Scenario: Invalid payload falls back to seed
- **WHEN** the stored `data` fails `AppData` validation
- **THEN** the app SHALL use the seed and SHALL ignore the invalid payload

#### Scenario: Malformed JSON falls back to seed
- **WHEN** the stored value is not valid JSON or lacks `data`
- **THEN** the app SHALL use the seed without throwing

#### Scenario: Valid payload is restored
- **WHEN** the stored envelope contains valid `AppData`
- **THEN** the app SHALL restore that data instead of the seed

### Requirement: Legacy v11 migration
The system SHALL migrate a legacy `controladoria-financeira-2026-v11` payload into the v12 shape by mapping `cheques` to `delinquency`, `faturamento` to `revenue`, positional creditor arrays to `{ name, deposited, returned }` objects, and preserving `expenseGroups`, `budgetGroups`, `indicators`, and `dataQuality`. The migrated result SHALL be validated before use.

#### Scenario: v11 keys are mapped
- **WHEN** a v11 payload has `cheques` and `faturamento`
- **THEN** the migrated data SHALL expose `delinquency` and `revenue` with the same values

#### Scenario: Positional creditors become objects
- **WHEN** a v11 delinquency creditor is `[name, deposited, returned]`
- **THEN** the migrated creditor SHALL be `{ name, deposited, returned }`

#### Scenario: Migration failure falls back to seed
- **WHEN** a v11 payload cannot be migrated into valid `AppData`
- **THEN** the app SHALL use the seed

### Requirement: Newer-wins selection
When both a saved payload and the seed are available, the system SHALL compare `sourceImportedAt ?? savedAt` against the seed's `dataQuality.importedAt` and SHALL keep the saved payload when the saved time is greater than or equal to the seed time. Unparseable timestamps SHALL be treated as zero.

#### Scenario: Saved payload is newer
- **WHEN** the saved source time is later than the seed `importedAt`
- **THEN** the saved payload SHALL be used

#### Scenario: Equal times keep saved payload
- **WHEN** the saved source time equals the seed `importedAt`
- **THEN** the saved payload SHALL be used

#### Scenario: Older saved payload is ignored
- **WHEN** the saved source time is earlier than the seed `importedAt`
- **THEN** the seed SHALL be used

### Requirement: Active month derivation
The system SHALL derive `activeMonths` from actual expense or revenue movement whenever data is loaded, migrated, reset, or replaced, and SHALL NOT persist it in the envelope. Budget, targets, indicators, and delinquency SHALL NOT unlock a month, and the list SHALL default to January when nothing is active.

#### Scenario: Restore derives active months
- **WHEN** restored data has movement through March
- **THEN** the active months SHALL be January through March

#### Scenario: Envelope omits active months
- **WHEN** data is persisted
- **THEN** `activeMonths` SHALL NOT be part of the stored `data`

#### Scenario: Empty data keeps January
- **WHEN** restored data has no actual expense or revenue movement
- **THEN** the active months SHALL be `["Janeiro"]`

### Requirement: Single writer with hydration gate
The `AppDataProvider` SHALL be the only writer of persisted data, and presentational components SHALL NOT access `localStorage` directly. The provider SHALL restore before persisting so the seed never overwrites an existing saved payload.

#### Scenario: Restore precedes persist
- **WHEN** the app mounts with a saved payload present
- **THEN** the provider SHALL restore it before any write can occur

#### Scenario: Provider owns writes
- **WHEN** a component needs to change data
- **THEN** it SHALL dispatch through the provider and SHALL NOT call `localStorage` itself

#### Scenario: Server render is deterministic
- **WHEN** the app is prerendered without a browser
- **THEN** the provider SHALL render the seed state and SHALL defer storage reads to the client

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
