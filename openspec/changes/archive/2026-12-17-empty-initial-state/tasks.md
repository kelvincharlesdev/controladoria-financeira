## 1. Contracts and empty data

- [x] 1.1 Split the AppData data-quality contract from strict import data quality so app payloads may have `null` import metadata while parser imports still require source, timestamp, cutoff, and audit.
- [x] 1.2 Add `src/core/empty-data/` with `EMPTY_APP_DATA` and `isEmptyAppData`, export it from the core barrel, and remove the `src/core/seed/` runtime export.
- [x] 1.3 Add unit specs proving `EMPTY_APP_DATA` parses as `AppData`, contains no fabricated records, and is detected by `isEmptyAppData`, while invalid imported metadata still fails the strict schema.
- [x] 1.4 Update `buildBaseSummary` and its consumers for nullable app metadata without changing populated fallback wording.

## 2. Restore and persistence

- [x] 2.1 Rewrite `restoreAppData` to accept only v12/v11 inputs, ignore empty candidates, pick the newest non-empty candidate with the v12 tie rule, and fall back to `EMPTY_APP_DATA`.
- [x] 2.2 Update `createInitialState`, reducer, hydrate, and `AppDataProvider` to start from empty data, remove `resetToSeed`, and skip persisting while data is empty.
- [x] 2.3 Update context, hooks, and any test contexts to remove `resetToSeed`; add an empty-data selector hook if needed.
- [x] 2.4 Update persistence/restore/store specs for empty fallback, ignoring empty candidates, skip-persist on empty, and existing valid v12/v11 restore behavior.

## 3. Empty onboarding UI and import triggers

- [x] 3.1 Add `src/components/empty-state/` with pt-BR copy about the missing base and local browser storage, a heading, and an action slot.
- [x] 3.2 Add a `variant` prop to `ImportPanel` (`header` default, `primary` onboarding CTA), let the shell own persistent success feedback via an optional callback, and use stable React `useId` ids in `ImportDialog` so multiple triggers do not collide.
- [x] 3.3 Update `AppShell` to render the empty-state panel in the main landmark when data is empty, hide `BaseSummary`, keep navigation/live-region/skip-link and persistence-warning behavior, render a shell-owned toast outside the data switch, move focus to main content after onboarding success, and show the active screen plus base summary after import.
- [x] 3.4 Add static-render container/component specs for the fresh empty shell, tab switching while empty, base-summary hiding, onboarding CTA presence, and shell-owned feedback ownership; cover dialog open/cancel/import, success toast, focus transfer, and reload interactively in the manual browser check.

## 4. Test fixture migration

- [x] 4.1 Move the synthetic demo payload to `tests/fixtures/synthetic-data.ts` and add a deterministic test provider helper for populated page specs.
- [x] 4.2 Update all specs importing `@/core/seed` or rendering populated pages through `AppProvider` to use the test fixture/helper, keeping financial assertions unchanged.
- [x] 4.3 Verify no runtime source under `src/` imports the synthetic fixture or references synthetic demo data.

## 5. Documentation and verification

- [x] 5.1 Update `README.md`, `AGENTS.md`, and `docs/manual-parity.md` for empty-first startup, removal of the runtime seed fallback, and the onboarding/import check with review date.
- [x] 5.2 Run `pnpm verify` and confirm typecheck, lint, all specs, and static export pass.
- [x] 5.3 Perform the manual fresh-browser check: empty onboarding is shown immediately, import dialog works, successful import reveals the active screen, and reload restores the imported base without synthetic data.
