# Quality review — migrate-app-shell

- **Change:** migrate-app-shell
- **Date:** 2026-12-03
- **Checks:** typecheck PASS · lint PASS · test PASS (36 files, 186 passed, 1 skipped) · build PASS (static export)
- **Verdict:** PASS

---

# Review quality — migrate-app-shell

**Verdict: PASS**

## Summary

All seven prior findings have been addressed and verified in the affected files: timezone-pinned date formatting, direct `active-months` import, newest-of-both-keys restore with tie preference, derived seed `annualBudget`, legacy `<strong>` warning-count emphasis, decorative logo `aria-hidden`, and reconciled artifacts. The change continues to match the proposal, design, specs, and legacy parity rules, and the deterministic gate is green. No BLOCKER, HIGH, MEDIUM, or LOW findings remain.

## Findings

No findings.

## Parity notes

Resolved since prior review:

- `src/core/format/format.ts:50-54` now pins `timeZone: "America/Sao_Paulo"`, removing the prerender/browser TZ hydration risk.
- `src/state/app-data/store.ts:1` now imports `@/core/import/active-months` directly, so the root-layout client bundle no longer pulls the SheetJS-backed import barrel.
- `src/core/persistence/restore.ts:32-65` collects both candidates, filters those that beat the seed, and selects the newest (v12 on ties); `restore.spec.ts:84-104` covers newer-v11-over-older-v12 and v12 tie preference.
- `src/core/seed/demo-data.ts:9-11,95-116` derives `annualBudget` from the monthly budget arrays, making the seed internally consistent.
- `src/components/base-summary/base-summary.tsx:18-27` + `summary.ts:21-24` render the warning count inside `<strong>` with the remaining legacy text, matching the legacy banner emphasis.
- `src/components/top-bar/top-bar.tsx:5-9` marks the brand mark `aria-hidden="true"`; the adjacent `<strong>` still names the app.
- `openspec/changes/migrate-app-shell/design.md:146-151` and `tasks.md:46-48` now state that `formatDateTime` is the only new helper and why.

Passed:

- Tab order, labels, stable keys, and default active target (`despesas`) match the legacy navigation; exactly seven targets, no extras.
- Active tab uses `aria-current="page"` on real buttons inside a labeled `<nav>`; header/nav persist, only the active page area renders, and keyboard operation works.
- `lang="pt-BR"`, title “Controladoria Financeira 2026”, and base-summary fallbacks (`base incorporada`, `data não informada`, January) match the legacy banner; timestamp format matches `dateStyle: "short"`/`timeStyle: "short"` with the documented São Paulo zone.
- v11 migration maps keys/positional creditors, preserves groups/indicators/dataQuality, validates before use; v12 envelope is `{ savedAt, sourceImportedAt, data }`.
- Newer-wins uses `sourceImportedAt ?? savedAt`, keeps saved data on equality, treats unparseable timestamps as zero, and now evaluates both keys.
- `activeMonths` derives from actual expense/revenue movement, defaults to January, is not persisted; provider remains the single writer with a restore-before-persist gate and storage-failure containment.
- Seed is synthetic, parses as AppData, uses twelve slots, and contains no real creditor/workbook content; no new dependencies.
- Boundary policy passes per the reported lint; no presentational component reads `localStorage` or imports domain/import engines.

Pending manual checks / limitations:

- The legacy HTML is read-blocked in this sandbox; legacy parity was assessed via permitted grep excerpts plus specs/design/AGENTS, not a live side-by-side.
- Visual side-by-side of the shell layout and base-summary emphasis was not performed.
- The empty-string `sourceImportedAt` edge now follows the spec’s `??` semantics rather than legacy `||`; this only affects hand-edited/malformed envelopes and is not reachable from `encodeEnvelope` (which writes a non-empty importedAt or null).
- Deterministic checks were taken as reported (`typecheck`, `lint`, `test` 186 passed/1 skipped, `build`); this review is read-only and did not re-run commands.
