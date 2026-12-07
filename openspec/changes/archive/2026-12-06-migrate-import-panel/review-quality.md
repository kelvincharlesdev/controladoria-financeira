# Quality review — migrate-import-panel

- **Change**: `migrate-import-panel`
- **Date**: 2026-12-06
- **Checks**: typecheck PASS · lint PASS · test PASS (202 passed, 1 skipped) · build PASS
- **Verdict**: PASS

> Direct frontend review executed by the orchestrator after the reviewer
> subagent delegation was cancelled by the environment. Read-only; no product
> code was modified during this review.

## Findings

### BLOCKER

None.

### HIGH

None.

### MEDIUM

None.

### LOW

1. Focus is not trapped inside the dialog
   (`src/components/import-dialog/import-dialog.tsx`). Tabbing past the last
   control can move focus into the background header. The spec only requires
   focus entry, Escape-to-close, and focus return, all of which are implemented;
   a future hardening change could add a focus trap.
2. The dialog and toast are rendered inside the header actions subtree
   (`src/containers/import-panel/import-panel.tsx`, mounted from
   `src/containers/app-shell/app-shell.tsx`). The overlay is `position: fixed`,
   so behavior is correct, but a portal would be semantically cleaner.

## Requirement checks

- Import trigger opens the dialog; no "Baixar HTML revisado"; no reset control —
  PASS (`src/containers/import-panel/import-panel.tsx`,
  `src/components/top-bar/top-bar.tsx`, `src/containers/app-shell/app-shell.tsx`).
- Dialog is labelled, multi-file, `.xlsx`/`.xls`, lists files, Cancelar and
  Processar, disabled while busy — PASS
  (`src/components/import-dialog/import-dialog.tsx`).
- All-or-nothing application; failure keeps previous data; warnings do not block —
  PASS (`src/state/app-data/import.ts`,
  `src/containers/import-panel/import-panel.tsx`).
- Import-only fields are not persisted; `activeMonths` returned for feedback —
  PASS (`src/state/app-data/import.ts`, covered by
  `src/state/app-data/import.spec.ts`).
- Injected local time, cutoff left to the engine — PASS
  (`src/state/app-data/import.ts`).
- Success toast with warning count and last active month; errors stay in the
  dialog; base summary refreshes through the provider — PASS
  (`src/containers/import-panel/messages.ts`,
  `src/containers/import-panel/import-panel.tsx`).
- Focus enters dialog, Escape closes, focus returns to trigger, live regions —
  PASS (`src/components/import-dialog/import-dialog.tsx`,
  `src/containers/import-panel/import-panel.tsx`).
- Boundary policy: containers/components do not import `src/core/import`; the
  engine is reached through a lazily loaded state wrapper — PASS
  (`pnpm lint`, `src/containers/import-panel/import-panel.tsx`).
- Legacy parity: trigger/title/actions/toast wording and no HTML export — PASS.

## Notes

- Component interaction tests are limited to static markup because the project
  uses Vitest in a Node environment without jsdom or a DOM testing library. The
  interactive paths are covered by pure-helper specs plus manual/code review.
