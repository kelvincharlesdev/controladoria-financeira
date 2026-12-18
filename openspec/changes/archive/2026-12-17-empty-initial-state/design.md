## Context

The migrated app currently renders a synthetic seed (`DEMO_DATA`) until a valid saved v12 payload or migrated v11 payload is restored. This came from `migrate-app-shell` to keep the legacy parity harness deterministic without committing the legacy demo data, which embeds real financial values. In production, however, an anonymous browser with no saved payload shows invented creditors, channels, and totals, which is misleading for a single-user local dashboard whose primary action is importing a workbook.

The persistence contract is already versioned and local: `controladoria-financeira-2026-v12` stores `{ savedAt, sourceImportedAt, data }`; v11 is migrated on read; `AppData` is validated with Zod before use. Existing stored non-empty payloads must continue to restore unchanged. The legacy HTML remains the parity reference only for imported data, calculations, labels, and formatting; it does not define the production onboarding behavior.

## Goals / Non-Goals

**Goals:**
- Start a fresh browser with a clear, accessible, pt-BR empty state instead of synthetic data.
- Keep all imported-data calculations, formatting, golden parity, and the seven screens unchanged once data exists.
- Keep `AppData` schema-valid for persistence and restore while representing absent import metadata honestly (no sentinel dates, no fake source names).
- Remove synthetic demo values from runtime source and the static bundle; retain a synthetic fixture for deterministic tests.
- Preserve v12 restore and v11 migration for existing users; never let the empty placeholder overwrite an imported base.

**Non-Goals:**
- No login, accounts, backend, database, cloud sync, or multi-user storage.
- No new reset/clear-data control, no editing UI, no multi-year support.
- No redesign of the seven screens when populated, no changes to domain calculations or thresholds.
- No real workbook or real financial value in git, fixtures, docs, or `out/`.

## Decisions

### 1. Empty `AppData` placeholder instead of a nullable app state

Add a pure `src/core/empty-data/` slice exporting `EMPTY_APP_DATA: AppData` and `isEmptyAppData(data)`. `EMPTY_APP_DATA` uses empty revenue months/channels/totals with `hasTargets: false`, empty delinquency/expense/budget/indicator arrays, no `debtProjection`, and a data-quality block with `source: []`, `warnings: []`, `importedAt: null`, `baseCutoffDate: null`, and `audit: null`.

Keep `AppData` as a non-null object so hooks, reducer, domain selectors, persistence encode/decode, and component props keep their current shape. The UI gates on `isEmptyAppData(data)` in the shell and does not compute or render financial screens for the placeholder. Rationale: this is the smallest change that avoids `AppData | null` branching across every selector and prop while still presenting an honest empty state.

Alternatives considered: making provider data nullable (large type ripple across hooks, blocks, tests, and chart builders); keeping a seed but hiding it until import (still ships synthetic values and can leak through other surfaces); storing a sentinel timestamp/source in `dataQuality` (renders misleading metadata and weakens validation).

### 2. Split strict import data quality from app data quality metadata

Keep `importDataQualitySchema` strict for parser output (import must always provide source files, timestamp, cutoff, and audit). Add an app-level data-quality schema for `AppData` that uses the same fields but allows `importedAt`, `baseCutoffDate`, and `audit` to be `null`; `source` and `warnings` remain arrays. `ImportedData` still requires the strict shape and is assignable to app data.

Update the handful of consumers (`buildBaseSummary`, validation-only helpers) to accept the nullable metadata. Existing non-empty payloads still validate, and envelope `sourceImportedAt` continues to map `importedAt ?? null`. This avoids fake sentinel dates like `1970-01-01` or placeholder audit strings.

### 3. Empty-first restore and persistence

`restoreAppData` no longer takes a seed and no longer compares candidates to a seed timestamp. It decodes v12, migrates v11, discards any candidate for which `isEmptyAppData` is true, then selects the newest remaining candidate using `sourceImportedAt ?? savedAt` parsed as a timestamp (unparseable = 0; ties prefer v12). If no valid non-empty candidate exists, it returns `EMPTY_APP_DATA` with source `"empty"`.

The provider initial state and hydrate fallback use `EMPTY_APP_DATA`. `AppDataProvider` writes only after hydration and only when data is non-empty; the empty placeholder is never persisted. `persistAppData`/warning logic therefore does not raise a storage warning just because the app is empty. Remove `resetToSeed` from context/reducer/hooks because no UI control uses it and it conflicts with empty-first semantics.

Rationale: existing users keep their saved base, old v11 data still migrates, and a fresh browser stays truly empty. A stored malformed payload still falls back to empty rather than crashing or being trusted. The tie rule between v12 and v11 is preserved for deterministic tests.

### 4. Shared onboarding state and a primary import trigger

Add a presentational `src/components/empty-state/` with a heading, pt-BR copy explaining that no base is imported and data stays in this browser, and an action slot. In `AppShell`, when `isEmptyAppData(data)` is true, render this panel in the main landmark instead of `BaseSummary` and the active screen; keep the top bar, navigation, skip link, active-screen live announcement, persistence warning, and error boundary. Selecting a tab still updates active state and announces the screen, but the main area keeps the shared empty panel and never renders fabricated charts/totals. Once an import replaces data, the currently active screen appears and `BaseSummary` returns.

Extend `src/containers/import-panel/` with a `variant` prop (`"header"` default, `"primary"` for the onboarding CTA) so both the header trigger and the empty-state primary button reuse the exact validated upload flow, file limits, dialog focus management, and error handling. Both instances write only through `useAppActions().replaceData`. Success feedback is delegated through an optional `onImportSuccess` callback to a `Toast` mounted by `AppShell` outside the empty/populated switch, so it survives the empty-state panel unmounting after onboarding import. When onboarding succeeds and the primary trigger disappears, the shell moves focus to `#main-content`; cancel and Escape still return focus to the mounted trigger. Use React `useId` for dialog title/description/input ids so two closed instances cannot collide. Rationale: avoids lifting dialog state into a new global provider, keeps the single all-or-nothing write path, and prevents losing feedback or dropping focus to the document body during the shell transition.

Alternatives considered: opening the dialog via DOM id lookup or custom events from the empty-state button (fragile and bypasses React ownership); duplicating the upload logic in a second component (risks divergent validation); hiding navigation while empty (conflicts with the shell's seven persistent tab targets and keyboard navigation tests).

### 5. Test-only synthetic fixture

Move the synthetic `DEMO_DATA` payload out of runtime source to `tests/fixtures/synthetic-data.ts` (it is already synthetic and privacy-safe). Update specs that used `@/core/seed` to import the fixture via a test helper or relative path. Add a small test helper for wrapping page components in `AppDataContext.Provider` with the synthetic fixture and derived active months; empty shell/provider specs render without any fixture. Remove `src/core/seed/` and its `src/core/index.ts` export so the static bundle contains only `EMPTY_APP_DATA`, not demo rows. This keeps deterministic tests while ensuring production never ships demo values.

### 6. Documentation and parity record

Update `README.md`, `AGENTS.md`, and `docs/manual-parity.md` to state empty-first behavior, remove the seed-fallback description, and record the new onboarding/import transition check with date. Preserve the legacy parity claims and review-gate workflow.

## Risks / Trade-offs

- [Existing tests and snapshots assume render-with-seed] → Move the synthetic fixture to tests and wrap populated page specs with a deterministic provider; add focused specs for empty shell, restore, and no-persist behavior. Run full `pnpm verify`.
- [Relaxing app data-quality metadata could let invalid imports slip through] → Keep strict `importDataQualitySchema` for parser/import output and only relax `AppData`; add schema specs proving empty metadata parses while invalid imported metadata still fails.
- [A malformed or old saved payload could be overwritten by the empty state] → Never persist empty data and only persist after hydration; add tests that an existing valid saved payload still wins over the empty placeholder.
- [Two import trigger instances could duplicate dialog ids or live regions] → Use `useId` in `ImportDialog`; delegate success feedback to one shell-owned `Toast` status region and keep dialogs closed until opened. Cover static ownership in specs and the interaction transition in the manual browser check.
- [Users with a previously persisted seed payload already in localStorage] → This change prevents new synthetic seeding and never writes empty data; it does not delete or rewrite existing user storage. Existing saved payloads restore as before; if a browser only has a previously saved synthetic envelope, it will restore until the user imports or clears storage. This is acceptable for local migration and avoids destructive data deletion.
- [Static export prerender shows empty state briefly before restore] → Server and first client render both use `EMPTY_APP_DATA`, avoiding hydration mismatch; restore runs in the existing mount effect. If flicker proves noticeable in manual checks, keep the current hydration gate rather than rendering fake data.

## Migration Plan

1. Land schema + empty data + restore/provider changes with tests first (no UI seed dependency).
2. Add empty-state UI and import variant; update shell and specs.
3. Move synthetic fixture and update tests/docs/AGENTS.
4. Run `pnpm verify`, manual smoke check in a fresh browser and with an existing saved payload, then run `/opsx-review` before archive.

Rollback: revert the change; existing v12/v11 payloads remain compatible both before and after because stored envelope shape is unchanged and empty data is never written.

## Open Questions

- None blocking. Exact onboarding copy can be finalized in implementation while keeping pt-BR and the required CTA label "Importar planilhas".
