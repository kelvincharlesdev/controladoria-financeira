## Context

Change 4 of the migration roadmap, depending on the foundation (change 1) and
the pure domain contracts (change 2). Changes 2 and 3 delivered `src/core/domain`
and `src/core/import`, but the application still renders a static placeholder in
`src/app/page.tsx`: there is no `AppData` contract, no seed, no provider or
reducer, no persistence envelope, and no navigation. The legacy dashboard keeps
all of this in one file with a top-level `appData`, a mutable `ACTIVE_MONTHS`, and
DOM-driven tab switching.

Constraints:

- `src/core/` is pure TypeScript: no React, Next, Node, browser globals, or
  `localStorage`. ESLint enforces the layer boundaries.
- `src/types/` is the leaf contract layer; it may only import other `src/types`.
- `src/state/` owns the provider and reducer; `src/hooks/` exposes selectors;
  presentational components never write storage.
- Year is fixed to 2026; month-indexed arrays have twelve slots.
- Real workbooks, private fixtures, private golden captures, and the legacy file's
  real `DEMO_DATA` are never committed or bundled.
- The app is a static export; the server render has no browser storage.

## Goals / Non-Goals

**Goals:**

- Define the `AppData` contract that pages and the import panel consume.
- Provide a synthetic fallback seed shaped as `AppData`.
- Persist under `controladoria-financeira-2026-v12` with a validated envelope,
  v11 → v12 migration, and newer-wins selection.
- Make `AppDataProvider` the single writer and derive `activeMonths`.
- Render the client shell with the seven legacy-order tab targets and placeholders.

**Non-Goals:**

- Page content, charts, drilldowns, and calculations for screens 6–12.
- The import panel, file picker, toasts, and applying imported data (change 5).
- "Baixar HTML revisado" and any export of the HTML.
- Per-tab Next.js routes, URL routing, or deep links.
- Editing financial data, multi-year support, login, or a backend.
- Copying the real legacy `DEMO_DATA` into source.

## Decisions

### 1. `AppData` lives in `src/types/app-data.ts` and excludes derived state

Compose `appDataSchema` from `revenueSchema`, `delinquencySchema`,
`expenseGroupSchema`, `budgetGroupSchema`, `indicatorSchema`,
`importDataQualitySchema`, and optional `debtProjectionSchema`. The inferred
`AppData` is the single data contract for state, persistence, and pages.

`activeMonths` is intentionally not part of `AppData` and is not persisted: it is
derived from actual movement with `recalculateActiveMonths()` on every load,
migration, reset, and future import. This matches the legacy `ACTIVE_MONTHS`
recalculation and avoids persisting data that can drift from its source.

Alternatives: store `activeMonths` in the envelope (can drift, and change 3
already made it derivable); reuse `ImportedData` directly (it carries
`budgetActualGroups` and parser metadata that pages do not need and that would
force persistence to know import internals).

### 2. Synthetic seed in `src/core/seed`, not the legacy capture

Add `src/core/seed/demo-data.ts` exporting a committed payload typed as
`AppData` with obviously fake names and amounts, twelve-slot arrays, and a fixed
`dataQuality.importedAt`. The seed is the fallback and the newer-wins reference.

Rationale: the legacy `DEMO_DATA` embeds real financial data and cannot be
committed or bundled. A build-time extraction from the gitignored legacy file
would break static builds on a clean clone. A synthetic seed keeps the app
functional, testable, and privacy-safe. The seed's `dataQuality.importedAt` is
old enough that real saved data wins, but valid so comparisons are deterministic.

Alternatives: ship the real `DEMO_DATA` (privacy violation); require an import
before rendering (no usable fallback/empty app).

### 3. Pure persistence core with a storage adapter in state

Add `src/core/persistence` with pure functions over strings and plain objects:
`encodeEnvelope(data, savedAt)`, `decodeEnvelope(raw)`, `migrateV11Payload(raw)`,
`selectRestoredData(saved, seed)`, and `restoreAppData(rawV12, rawV11, seed)`.
The browser `Storage` is read/written only by `src/state`.

Rationale: keeps core testable and free of browser globals, and keeps the writer
in one place. The envelope mirrors the legacy contract exactly: `savedAt`,
`sourceImportedAt` (`dataQuality.importedAt ?? null`), and `data`.

Alternatives: let core call `localStorage` (breaks the boundary and tests);
persist from components (multiple writers, races).

### 4. v11 → v12 migration maps legacy keys and creditor shapes

`migrateV11Payload` maps `cheques` → `delinquency`, `faturamento` → `revenue`,
converts positional `[name, deposited, returned]` creditors into
`{ name, deposited, returned }`, drops unknown legacy fields, then validates the
normalized payload with `AppData`. Legacy `faturamento` channel extras such as
`difference` are stripped by the schema. On any failure the caller uses the seed.

Rationale: AGENTS mandates the key mapping and object creditors, and the legacy
`faturamento` shape already matches the new revenue contract apart from extra
fields.

### 5. "Newer wins" with equal timestamps preferring saved data

Compare `Date.parse(saved.sourceImportedAt ?? saved.savedAt ?? 0)` with
`Date.parse(seed.dataQuality.importedAt)`. Saved data is kept when its time is
greater than or equal to the seed time; otherwise the seed is used. Unparseable
timestamps evaluate to zero.

Rationale: preserves the legacy rule (`>=` keeps the saved payload) and prevents
an older local copy from overriding a newer embedded base.

### 6. Provider initializes to the seed and gates writes on hydration

`AppDataProvider` uses a reducer with `replaceData`, `resetToSeed`, and internal
`hydrated` actions. Initial render is the seed for deterministic SSR. A mount
effect restores v12 then v11 through the pure core, derives `activeMonths`, and
only then enables persistence. The persist effect writes the current data on
change after hydration, catching storage errors without crashing.

Present selectors in `src/hooks`: `useAppData()`, `useActiveMonths()`,
`useDataQuality()`, `useAppActions()` (or equivalent). The provider is mounted in
`src/app/layout.tsx` so every tab renders inside it.

Alternatives: read storage in a lazy initializer (hydration mismatch on static
export); use a client-only guard that renders nothing until mount (flash and
worse accessibility).

### 7. Shell is a client container with stable tab keys and placeholders

Add `src/containers/app-shell/` composing a header, a navigation block, and a
page area. `src/components/` holds the top bar and nav button presentational
units. Tab state is local client state keyed by the legacy `data-page` values
(`home`, `cheques`, `despesas`, `orcamento`, `indicadores`, `endividamento`,
`precificacao`). Labels stay in legacy order. Each not-yet-built screen renders a
pt-BR placeholder; later page changes replace the placeholder for their key
without touching the shell. The base summary uses `src/core/format` and
`dataQuality`, with legacy fallback wording for missing metadata.

Rationale: matches the legacy single-page switcher so later pages slot in
without routing changes, and keeps business calculations out of this change.

Alternatives: one Next.js route per tab (changes the legacy behavior, more shell
work); build pages now (scope creep into changes 6–12).

### 8. Keep the existing formatters, add only a timestamp helper

Use the existing `src/core/format` helpers for currency, percentages, and
numbers. The base summary needs the legacy short date/time text, and no date
helper existed, so add one `formatDateTime` helper with an explicit
`America/Sao_Paulo` timezone so the prerendered shell and the browser agree.

## Risks / Trade-offs

- [Seed visible flash before restore] → Render the seed deterministically and
  restore in one mount effect; gate persistence so no seed write races the
  restore. Pages later can show a neutral loading state if needed.
- [A stale v11 payload overrides a newer seed] → Apply newer-wins to both keys
  before choosing; invalid or older payloads fall back to the seed.
- [Stored payload drifts from `AppData` after future changes] → Always validate on
  restore and treat failure as seed; add contract specs for each new field.
- [Synthetic seed hides real-data regressions] → Seed is only a fallback; parity
  tests continue to use synthetic golden fixtures and optional private captures.
- [Placeholder screens look unfinished] → Placeholders are explicit pt-BR empty
  states that say the analysis is pending; each page change replaces one.
- [Boundary regressions from importing core into components] → Keep reads in
  `src/hooks`/`src/state` and rely on the existing boundaries lint in the gate.

## Migration Plan

1. Land contracts, seed, and pure persistence with unit specs first.
2. Add the reducer/provider/hooks and mount the provider in the root layout.
3. Replace the static page with the client shell and placeholders.
4. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`; then
   `/opsx-review`.
5. Rollback: remove the provider mount and restore the previous placeholder page;
   committed seed/contracts are additive and the v12 key is unused until then.

## Open Questions

- None blocking. The base summary wording will follow the legacy banner, and the
  exact placeholder text can be refined during implementation without changing
  the contract.
