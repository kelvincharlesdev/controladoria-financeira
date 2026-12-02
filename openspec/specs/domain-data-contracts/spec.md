# domain-data-contracts Specification

## Purpose
TBD - created by syncing change migrate-core-domain. Update Purpose after archive.
## Requirements
### Requirement: Domain entity contracts
The system SHALL define Zod schemas for the domain entities consumed by pure calculations, and SHALL derive their TypeScript types with `z.infer`. The covered entities are revenue (totals and channels), delinquency months and creditors, expense groups, budget groups, indicators with values and history, and debt projection. Month-indexed arrays (`actual`, `budget`, indicator `values`) SHALL contain exactly twelve slots.

#### Scenario: Valid domain entities parse
- **WHEN** a well-formed revenue, delinquency, expense, budget, indicator, or debt payload is parsed by its schema
- **THEN** parsing SHALL succeed and the inferred TypeScript type SHALL be usable without casts

#### Scenario: Month-indexed arrays require twelve slots
- **WHEN** an expense group `actual`, a budget group `actual` or `budget`, or an indicator `values` array is parsed with fewer or more than twelve slots
- **THEN** the schema SHALL reject the payload

#### Scenario: Non-finite values are rejected
- **WHEN** a numeric domain field contains `NaN`, `Infinity`, or a non-numeric string
- **THEN** the schema SHALL reject the payload

### Requirement: Delinquency creditor shape
Delinquency creditors SHALL be represented as objects `{ name, deposited, returned }` rather than positional arrays.

#### Scenario: Object creditors are accepted
- **WHEN** a delinquency month is parsed with creditors shaped as `{ name, deposited, returned }`
- **THEN** parsing SHALL succeed

#### Scenario: Positional creditors are rejected
- **WHEN** a delinquency month is parsed with creditors shaped as `[name, deposited, returned]`
- **THEN** the schema SHALL reject the payload

### Requirement: Contracts stay in the leaf type layer
The domain contracts SHALL live in `src/types/` and SHALL NOT import application, UI, state, or core modules.

#### Scenario: Contracts have no upward imports
- **WHEN** the lint boundaries check runs on the new `src/types/` files
- **THEN** no import of `src/app`, `src/containers`, `src/blocks`, `src/components`, `src/state`, or `src/core` SHALL be present

#### Scenario: Persistence envelope is excluded
- **WHEN** the domain contracts are inspected
- **THEN** they SHALL NOT define the storage key, `savedAt`, `sourceImportedAt`, or the seed data
