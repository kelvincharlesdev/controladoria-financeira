## Why

The app currently boots with the synthetic `DEMO_DATA` payload whenever no valid saved payload exists, so every first-time user in production sees invented creditors, channels, and financial totals before importing anything. For a local, single-user production dashboard, the safe and honest default is a clear empty state that invites the user to import their real workbook; synthetic data should exist only as a test fixture.

## What Changes

- Replace the runtime synthetic seed fallback with a schema-valid empty `AppData` initial state (`EMPTY_APP_DATA`) and remove the synthetic payload from runtime source and the static bundle.
- Represent an empty base with no revenue channels or movements, no delinquency records, no expense, budget, or indicator rows, and no debt projection; empty data quality has no source files, no import timestamp or cutoff, and no audit summary.
- Show a shared pt-BR onboarding empty state in the shell when no base has been imported, with a primary "Importar planilhas" action that opens the existing import dialog; keep navigation, top bar, keyboard access, and the active-screen announcement working without rendering fabricated KPIs or charts.
- Hide the active-base summary while the app is empty; show it again once an import replaces the empty state.
- Change restore and persistence semantics: when no valid saved v12 or migrated v11 payload exists, restore the empty state; select the newest timestamped non-empty payload between v12 and v11; never write the empty placeholder to `localStorage`; never let an empty payload beat an imported one.
- Remove the seed-specific `resetToSeed` API and move synthetic demo data to a test-only fixture so page/container specs keep deterministic inputs without bundling them.
- Update specs, docs, AGENTS instructions, and the manual parity checklist to reflect empty-first behavior.

## Capabilities

### New Capabilities
- None.

### Modified Capabilities
- `app-persistence`: initial state and restore fallback become empty data instead of a synthetic seed; empty data quality metadata is allowed; newer-wins compares only saved v12/v11 candidates and ignores empty payloads; the provider does not persist the empty placeholder.
- `app-shell`: seed-backed rendering becomes empty-state rendering with an onboarding panel and primary import action; base summary is hidden when empty; tabs remain available and selecting a tab does not fabricate data.
- `import-panel`: the header trigger remains, and the shell's onboarding primary trigger also opens the same import dialog; successful import replaces the empty state with the imported base.
- `app-hardening`: error recovery wording no longer refers to a seed reset; the empty state must remain accessible and recoverable like other screen content.

## Impact

- Affected areas: `src/types/` (data-quality schema for app data vs strict import output), new `src/core/empty-data/` (empty payload and `isEmptyAppData`), `src/core/persistence/` (restore and envelope), `src/core/seed/` removed from runtime, `src/state/app-data/` (initial state, reducer, provider, context), `src/hooks/` (empty-data selector), UI: `src/components/empty-state/`, `src/containers/app-shell/`, `src/containers/import-panel/`, `src/components/base-summary/`, tests and test fixtures, `README.md`, `AGENTS.md`, `docs/manual-parity.md`.
- No login, backend, API, database, multi-year, editing, or visual redesign is introduced. Legacy calculation/golden parity remains unchanged for imported data. No real workbook or real financial value is committed or bundled.
