## Why

The legacy dashboard is one HTML file with a top-level `appData` global, a
mutable `ACTIVE_MONTHS`, and a hand-written tab switcher. The new app has pure
domain and import slices but no application around them: `src/app/page.tsx` is a
static placeholder, there is no provider or reducer, no seed, and no
`localStorage` envelope. Change 5 and every page change need a stable shell, a
single data writer, and persisted state before they can be built.

## What Changes

- Add the `AppData` contract in `src/types/`: `revenue`, `delinquency`,
  `expenseGroups`, `budgetGroups`, `indicators`, `dataQuality`, and optional
  `debtProjection`, composed from the existing domain schemas.
- Add a pure `src/core/seed` slice with a synthetic, committed `DEMO_DATA`
  payload (clearly fake amounts, all twelve month slots) as the fallback seed.
  The real legacy `DEMO_DATA` stays inside the gitignored legacy file.
- Add a pure `src/core/persistence` slice: versioned payload encoding, Zod
  validation on restore, v11 → v12 migration (`cheques` → `delinquency`,
  `faturamento` → `revenue`, positional creditors → objects), and "newer wins"
  against the seed using `sourceImportedAt ?? savedAt`.
- Add `src/state/`: `AppDataProvider` and reducer as the single writer of
  `localStorage`, with a hydration gate so the seed never overwrites saved data.
- Add `src/hooks/`: read/select helpers for `AppData`, `activeMonths`, and
  reload/reset actions.
- Add the client app shell: top bar, navigation in legacy order, seven tab
  targets that switch the active page, and placeholders for screens delivered in
  changes 6–12. No page content, charts, or import panel in this change.
- Recompute `activeMonths` from actual expense or revenue movement whenever data
  is loaded, migrated, reset, or (later) imported.

## Capabilities

### New Capabilities

- `app-persistence`: the `AppData` contract, synthetic seed, versioned storage
  envelope under `controladoria-financeira-2026-v12`, v11 → v12 migration,
  restore validation, newer-wins selection, and active-month derivation.
- `app-shell`: the single-page shell, legacy-order navigation and labels, seven
  tab targets with placeholders, active-tab state, and provider/reducer wiring
  that makes the shell the only data writer.

### Modified Capabilities

<!-- None. Domain and import requirements are unchanged; pages are out of scope. -->

## Impact

- New code: `src/types/app-data.ts`; `src/core/seed/` and
  `src/core/persistence/` with colocated `*.spec.ts`; `src/state/`; `src/hooks/`;
  `src/containers/app-shell/`; presentational `src/components/` for the top bar
  and navigation; `src/app/layout.tsx` / `src/app/page.tsx` render the shell.
- Extended contracts: `src/types/index.ts` re-exports `app-data`.
- Tests: unit specs for the AppData schema, seed shape, v11 migration, envelope
  round-trip, newer-wins, and active-month recalculation. No browser or e2e
  runner.
- Unchanged: domain calculations, import parsers, dependencies, and business
  thresholds. No new npm packages.
- Privacy: only the synthetic seed is committed; no real workbook, private
  fixture, or real `DEMO_DATA` capture enters `src/`, `public/`, or `out/`.
- Explicit non-goals: page content and charts (6–12), the import panel (5), the
  "Baixar HTML revisado" export, routes per tab, and any data editing.
