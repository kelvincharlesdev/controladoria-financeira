# migration-foundation Specification

## Purpose
TBD - created by archiving change migrate-foundation. Update Purpose after archive.
## Requirements
### Requirement: Repository safety and privacy boundary
The repository SHALL exclude real spreadsheets, real golden captures, environment files, build output, and dependencies from version control.

#### Scenario: Real workbooks are ignored
- **WHEN** git status runs after placing `.xlsx` files in `planilhas/` or `tests/fixtures/private/`
- **THEN** those files SHALL NOT appear as tracked or untracked changes

#### Scenario: Private golden captures are ignored
- **WHEN** a JSON capture is written to `tests/golden/private/`
- **THEN** it SHALL NOT be staged or committed

#### Scenario: Static bundle excludes real data
- **WHEN** the static export is produced
- **THEN** `planilhas/` and private fixture directories SHALL NOT be copied into the output

### Requirement: Pinned toolchain with static export
The project SHALL use the approved pinned versions and SHALL build as a static export.

#### Scenario: Versions match the plan
- **WHEN** dependencies are installed
- **THEN** Next.js SHALL resolve to 16.4.6, React to 19.3.0, TypeScript to 6.0.3, Tailwind CSS to 4.3.5, Zod to 4.6.7, Vitest to 5.1.2, and SheetJS to 0.20.3

#### Scenario: Static build succeeds
- **WHEN** `pnpm build` runs
- **THEN** it SHALL complete successfully and SHALL produce a static export without a server runtime

### Requirement: Strict type and architecture boundaries
The project SHALL enforce strict TypeScript and import boundaries between contracts, domain, and UI.

#### Scenario: Strict typecheck passes
- **WHEN** `pnpm typecheck` runs
- **THEN** it SHALL finish with zero TypeScript errors

#### Scenario: Domain layer has no React or DOM dependency
- **WHEN** files under `src/core/` are linted
- **THEN** imports of React, Next, `document`, `window`, `localStorage`, browser-only APIs, JSX, dynamic `import()`, `require()`, or host globals SHALL fail the lint

#### Scenario: UI does not import domain or import engines
- **WHEN** files under `src/components/` import from `src/core/domain` or `src/core/import`
- **THEN** the boundary lint SHALL report an error

### Requirement: Frozen legacy reference
The original dashboard SHALL be preserved unchanged in the local workspace as the parity reference and SHALL NOT be committed because it embeds real financial data.

#### Scenario: Legacy file is available locally
- **WHEN** the local workspace is inspected
- **THEN** `legacy/Controladoria_Financeira_2026 (3).html` SHALL exist and SHALL match the original file byte-for-byte

#### Scenario: Legacy file is not versioned
- **WHEN** git status runs
- **THEN** the legacy HTML SHALL be ignored and SHALL NOT be staged or committed

### Requirement: Unit-only golden parity harness
The project SHALL provide a unit-test harness that compares new implementations against golden JSON captured once from the legacy dashboard.

#### Scenario: Golden directories exist
- **WHEN** the test harness is inspected
- **THEN** `tests/golden/` SHALL exist for synthetic captures and `tests/golden/private/` SHALL exist for real captures

#### Scenario: Golden capture is documented and local
- **WHEN** a developer needs a real golden
- **THEN** the documented steps SHALL capture the legacy `localStorage` payload without adding a browser test suite

#### Scenario: No end-to-end test runner is required
- **WHEN** the quality scripts run
- **THEN** they SHALL use Vitest only and SHALL NOT require Playwright, Cypress, or axe

### Requirement: Automated review gate
Every change SHALL end with a quality and security review that produces archived reports.

#### Scenario: Review agents exist
- **WHEN** the OpenCode configuration is inspected
- **THEN** `frontend-reviewer` and `security-reviewer` subagents SHALL exist with read-only permissions

#### Scenario: Apply ends with review
- **WHEN** all tasks of a change are complete
- **THEN** the apply workflow SHALL run `/opsx-review` and write `review-quality.md` and `review-security.md` into the change directory

#### Scenario: Archive is blocked without green review
- **WHEN** a change has missing reports or a BLOCKER/HIGH finding
- **THEN** the archive workflow SHALL refuse to archive the change

### Requirement: Migration roadmap
The repository SHALL document the 13-change migration sequence and dependencies.

#### Scenario: Roadmap is versioned
- **WHEN** `openspec/roadmap.md` is read
- **THEN** it SHALL list all 13 changes, their dependencies, and their done criteria

### Requirement: No behavior changes in the foundation
This change SHALL NOT alter dashboard business behavior or ship product features.

#### Scenario: Foundation contains no domain implementation
- **WHEN** the foundation change is reviewed
- **THEN** it SHALL contain only tooling, contracts skeleton, legacy reference, harness, review gate, and roadmap

