# Security review — migrate-import-panel

- **Change**: `migrate-import-panel`
- **Date**: 2026-12-06
- **Checks**: typecheck PASS · lint PASS · test PASS (202 passed, 1 skipped) · build PASS
- **Verdict**: PASS

> Direct security review executed by the orchestrator after the reviewer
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

1. No client-side size pre-check before `arrayBuffer()`
   (`src/containers/import-panel/import-panel.tsx`, `readWorkbooks`). A very large
   file is fully allocated before the core enforces its 50 MB / sheet / cell
   limits. Threat model is a local single-user desktop app with no upload, so this
   is low risk; a future change could reject oversized files by `file.size` first.
2. Source file names are stored in `dataQuality.source` and persisted in the v12
   envelope (legacy parity). They are not logged and never leave the machine;
   this is expected behavior, not a leak.

## Control checks

- No network transport: files are read in memory and parsed locally; the only
  dynamic import is the local state wrapper. PASS.
- No logging of workbook bytes, contents, or file names. PASS.
- No `dangerouslySetInnerHTML`; all spreadsheet-derived text is rendered through
  React escaping. PASS.
- Extension guard plus core size/sheet/cell limits and Zod validation before
  apply. PASS (`src/containers/import-panel/files.ts`,
  `src/state/app-data/import.ts`, `src/core/import/orchestrate.ts`).
- Single persistence writer: the panel dispatches `replaceData`; only the
  provider writes the v12 envelope. PASS (`src/containers/import-panel/import-panel.tsx`,
  `src/state/app-data/provider.tsx`).
- No new dependencies; SheetJS remains the pinned official 0.20.3 tarball. PASS.
- No secrets, credentials, or private fixtures introduced. PASS.
