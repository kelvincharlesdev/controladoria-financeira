# Review security — migrate-core-import

- Date: 2026-12-03
- Reviewer: security-reviewer (read-only)
- Deterministic gate: `pnpm verify` green (141 passed, 1 skipped)

**Verdict: PASS**

## Summary

The import slice is pure, all-or-nothing, and does not touch persistence, the DOM, or HTML rendering, so XSS/localStorage/static-export data-exposure risks are not exercised here. Parser hardening from prior rounds is present: input count/byte caps, post-parse sheet/row/column/cell budgets, empty-workbook rejection, `cellHTML:false`/`cellFormula:false`, `header:1` array parsing (no parsed-object prototype surface), schema-validated options, safe alias handling, and basename sanitization. Committed fixtures/golden data are synthetic placeholders, and the private fixture/golden directories are gitignored and absent from the export bundle. No `BLOCKER` or `HIGH` findings remain; the residual items are supply-chain, DoS-hardening, and input-validation gaps.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| MEDIUM | `package.json:27`, `pnpm-lock.yaml:2230-2232` | SheetJS tarball is version-pinned but not integrity-pinned, so installs trust CDN bytes. | Lock entry is `resolution: {tarball: https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz}` with no `integrity:` (registry entries such as `pnpm-lock.yaml:2224` do carry one). Installed package reports `0.20.3`; no `xlsx@0.18.5` present. | Record the tarball SHA-512 in the lockfile (or vendor a checksummed copy / verify out-of-band) so installs fail on tampering. |
| MEDIUM | `src/core/import/orchestrate.ts:191-242` | Limits are enforced only after `XLSX.read` has fully parsed the buffer; the 50 MB cap bounds compressed bytes, not decompressed size, and the cell scan can be large. | `XLSX.read` at `:200-206` precedes `MAX_SHEETS`/`workbookWithinLimits`/`workbookHasCells` (`:217-242`). `MAX_CELLS_PER_SHEET` is per-sheet (`:27`), so up to 50 sheets × 2M cells can be scanned. | Inspect container entry sizes before full parse (or lower the per-input byte cap), add a workbook-wide cell budget, and avoid the full-cell scan when limits already reject. |
| LOW | `src/core/import/sheet-matching.ts:20-25` | An empty normalized sheet key matches every expected name. | `sheetKey` (`:3-9`) reduces a sheet named only with connectives/punctuation (e.g. `de`) to `""`; the inclusion branch then evaluates `target.includes("")`, which is always true. | Skip empty keys in the inclusion branch (`if (!key) return false;`) and require a minimum key length. |
| LOW | `src/core/import/indicators.ts:72-77,178`; `src/core/import/dates.ts:47-59` | Calendar validation accepts impossible days and then rolls them over. | `validCalendarDate` only checks `day <= 31`, so `2026-02-30` passes; `new Date(...).toISOString()` at `:178` shifts it into March. `dates.ts` has the same day-only bound. | Validate day against actual month length (reuse the UTC round-trip pattern in `src/types/import.ts:45-57`) before building the date. |
| LOW | `src/core/import/orchestrate.ts:188-206` | No file type/extension allowlist in core; any SheetJS-parseable content is accepted. | Every input is passed to `XLSX.read` after only a byte-length check; the UI `accept` list (change 5) is the only format gate. | Document the caller-side reliance or reject unsupported extensions/magic bytes in `importWorkbooks`. |
| LOW | `src/types/import.ts:59-61,127-128`; `src/core/import/orchestrate.ts:108,184` | Import time/date metadata is weakly validated. | `now` accepts any `Date.parse`-able string; `importedAt`/`baseCutoffDate` only require `min(1)`. A non-ISO `now` yields a malformed cutoff via `now.slice(0,10)`. | Require ISO 8601 for `now`/`today`/`cutoff` and validate stored dates with the calendar-date schema. |
| LOW | `src/core/import/orchestrate.ts:67-80` | Filename sanitization strips C0/DEL but not Unicode format/bidi characters. | Source names are stored in `dataQuality.source` and echoed in diagnostics (`:194,211,229,238,286,293`); bidi/zero-width characters could spoof log/UI text. | Strip Unicode `Cf` characters or restrict names to a safe charset. |

## Privacy check

- **Ignore rules:** `.gitignore:20-42` ignores `planilhas/`, `tests/fixtures/private/*`, `tests/golden/**/*.json` (only `*.synthetic.json` re-included), `tests/golden/private/*`, and `*.xlsx`/`*.xls`/`*.xlsm`/`*.csv`/`*.ods` with explicit synthetic un-ignores.
- **Working tree:** `tests/fixtures/private/` contains only `.gitkeep` plus ignored `planilha-exemplo-*-6h.xlsx`; `tests/golden/private/` contains only `.gitkeep`. No real creditor names or amounts were found in `src`, `tests`, `openspec`, or `scripts`; committed fixtures/golden use placeholders and round numbers. (I did not run `git check-ignore`; this is confirmed from the ignore rules and directory listing.)
- **Bundle exclusion:** `public/` does not exist. `out/` contains only the placeholder page and Next assets; a grep of `out/` found no `.xlsx`, private fixture, creditor/amount, or absolute user path. The only `dangerouslySetInnerHTML` is Next's static built-in 404 CSS, not spreadsheet data. `next.config.ts:4` sets `output: "export"`, and `src/app/` has only `layout.tsx`, `page.tsx`, and `globals.css` (no API routes).
- **Secrets / errors:** No `process.env`, `console.*`, Node/browser globals, or absolute paths in `src`; user-facing diagnostics are generic and use a sanitized basename, with no stack traces or raw file contents.
- **Not exercised:** This slice has no `localStorage` and no HTML rendering, so the persistence and XSS checklist items are deferred to changes 4–5.
