# Quality Review — `empty-initial-state`

- **Change:** `empty-initial-state`
- **Date:** 2026-12-17
- **Reviewer:** `frontend-reviewer`
- **Checks:** `pnpm verify` PASS — typecheck PASS, lint PASS (0 warnings), test PASS (547 passed / 1 skipped), build/static export PASS.
- **Verdict:** PASS

## Summary

The initial review returned FAIL for a HIGH lost-success-feedback issue and a MEDIUM focus-drop issue in the onboarding import transition. Both were fixed and re-reviewed: onboarding success feedback is now owned by a shell-level `Toast` outside the empty/populated switch (`src/containers/app-shell/app-shell.tsx:116`), both import triggers delegate through `onImportSuccess` (`src/containers/import-panel/import-panel.tsx:150-151,183`), and successful onboarding import moves focus to `#main-content` (`src/containers/app-shell/app-shell.tsx:38-43,56-59,79`). The empty predicate now covers the full metadata/revenue fields (`src/core/empty-data/empty-data.ts:23-40`), `PersistenceWarning` is rendered outside the switch (`src/containers/app-shell/app-shell.tsx:85`), and specs/tasks/design/manual checklist were updated consistently. No blocking findings remain; only two non-blocking LOW notes are listed below.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| LOW | `src/containers/import-panel/import-panel.tsx:80-85` + `src/containers/app-shell/app-shell.tsx:45-50` | The 4200 ms auto-dismiss timer effect is duplicated in the shell and in the standalone panel fallback (maintainability only; behavior is correct and each path is mutually exclusive in the shell). | Both files define `useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(timer); }, [toast])`. | Extract a shared `TOAST_DURATION_MS`/`useAutoDismissToast` helper or keep the timer solely in `Toast` when convenient. |
| LOW | `docs/manual-parity.md:80` | Sign-off row still read `Review gate (/opsx-review) \| PENDING \| 2026-12-17` while the checklist header claims every item has a recorded result/date. | Resolved as final bookkeeping when the PASS reports were saved. | Set the row to `PASS \| 2026-12-17`. |

## Parity notes

Resolved since the previous FAIL review:
- **Onboarding success feedback (was HIGH):** `AppShell` owns a single always-mounted `Toast` status region outside the data switch (`src/containers/app-shell/app-shell.tsx:30,56-59,116`); both header and primary `ImportPanel` receive `onImportSuccess` (`src/containers/app-shell/app-shell.tsx:69,89`); the panel calls the callback instead of setting a local toast and suppresses its local `Toast` when a callback is supplied (`src/containers/import-panel/import-panel.tsx:46,150-151,183`). Spec updated (`openspec/changes/empty-initial-state/specs/import-panel/spec.md`), static ownership covered (`src/containers/import-panel/import-panel.spec.tsx`, `src/containers/app-shell/app-shell.spec.tsx`), and manual headless Edge confirms the success message survives the empty-panel unmount (`docs/manual-parity.md`).
- **Focus after onboarding import (was MEDIUM):** `AppShell` holds `mainRef` and sets `focusMainOnPopulateRef` only when empty, then focuses `#main-content` (`tabIndex={-1}`) when `isEmptyData` turns false (`src/containers/app-shell/app-shell.tsx:31-43,56-59,79`); cancel/Escape and populated header imports still return focus to the mounted trigger. Spec scenarios updated (`openspec/changes/empty-initial-state/specs/import-panel/spec.md`); manual Edge confirms `document.activeElement` is the main landmark after onboarding success.
- **Empty predicate completeness (was LOW):** `isEmptyAppData` now also requires null `baseCutoffDate`, empty `warnings`, empty `revenue.months`, and falsy `hasTargets` (`src/core/empty-data/empty-data.ts:23-40`), with metadata-only/target-only non-empty cases in `src/core/empty-data/empty-data.spec.ts`.
- **Persistence warning parity (was LOW):** `PersistenceWarning` is now rendered outside the empty/populated switch (always mounted in `main`), matching design decision 4 (`src/containers/app-shell/app-shell.tsx:85`).
- **Tasks/specs/docs drift (was LOW):** `tasks.md` separates static-render spec coverage from manual interactive verification; `design.md` records the callback/focus design; `specs/import-panel/spec.md` adds MODIFIED requirements matching the existing main spec names; manual checklist adds onboarding feedback and focus rows.

Still holding from the prior review:
- **Empty-first contract:** `EMPTY_APP_DATA` is schema-valid with no fabricated rows; strict `importDataQualitySchema` still rejects null/empty import metadata (`src/types/import.ts:125-143`, `src/types/import.spec.ts`).
- **Restore/persistence:** empty candidates discarded, newest non-empty via `sourceImportedAt ?? savedAt` with v12 tie preference, unparseable=0, fallback `EMPTY_APP_DATA` (`src/core/persistence/restore.ts:32-64`); provider starts empty, restores before persisting, skips writes while empty (`src/state/app-data/provider.tsx`, `src/state/app-data/store.ts`).
- **Single writer / boundaries:** `localStorage` only in `src/state/app-data/storage.ts:31` via the provider; `src/core/seed/` and `resetToSeed` remain removed; synthetic fixture imported only by colocated `*.spec.ts(x)` files; layer directions hold.
- **Onboarding UI/a11y:** shared pt-BR panel with heading, browser-storage copy, primary "Importar planilhas" CTA (`src/components/empty-state/empty-state.tsx`); empty shell keeps skip link, focusable `#main-content`, polite tab live region, seven nav targets, hides `BaseSummary`, renders no financial content; `ImportDialog` uses `useId`-derived ids (`src/components/import-dialog/import-dialog.tsx:34-39`); focus trap/scroll lock/`returnFocusRef` intact (`src/hooks/use-dialog-focus.ts:59-99`).
- **Populated parity:** no calculation, threshold, formatting, parser, envelope, or label changes; existing golden/domain specs unchanged and passing.
- **Static bundle/privacy:** no runtime import of the synthetic fixture; no "Baixar HTML revisado" or reset controls; reported build/export PASS and clean-profile manual Edge checks show empty storage and no seed markers.

Not evidenced / pending:
- Deterministic commands were not rerun inside the read-only reviewer session; the reported `pnpm verify` result (547 passed / 1 skipped, lint 0 warnings, build PASS) is taken as authoritative.
- Actual screen-reader announcement (NVDA/VoiceOver) is not recorded; headless Edge live-region/focus behavior is documented.
- The 1 skipped test was not explained in the change artifacts.

Verdict: PASS
