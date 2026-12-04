# Review quality — migrate-core-import

- Date: 2026-12-03
- Reviewer: frontend-reviewer (read-only)
- Deterministic gate: `pnpm verify` green (141 passed, 1 skipped)

**Verdict: PASS**

## Summary

The change delivers a clean, pure `src/core/import` slice that matches its proposal, design, specs, and tasks: parsers return diagnostics, orchestration is all-or-nothing and non-mutating, contracts stay in `src/types`, and the synthetic golden plus unit specs cover the main paths. Architecture, privacy, single-writer, and active-month rules hold. The findings below are edge-case/robustness and coverage risks (MEDIUM/LOW); none are user-visible parity bugs proven against the legacy page, and no BLOCKER/HIGH was found. Note: the legacy HTML is gitignored and read-blocked in this sandbox, so legacy parity was assessed against the specs/design/AGENTS contract, not a live side-by-side.

## Findings

### BLOCKER

None.

### HIGH

None.

### MEDIUM

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| MEDIUM | `src/types/import.ts:59-74`, `src/core/import/orchestrate.ts:184,345` | `now` is only validated as “parseable”, but `today`/`baseCutoffDate` are derived with `slice(0,10)`. A non-ISO but parseable `now` yields a garbage date prefix instead of failing. | `isTimestamp` uses `Date.parse`; `today = options.today ?? options.now.slice(0,10)`; `resolveCutoff` falls back to the same slice. Indicator filtering then compares ISO dates against a non-ISO string. | Constrain `now` to ISO datetime in `importOptionsSchema`, or normalize via `new Date(now).toISOString().slice(0,10)` and validate the result. |
| MEDIUM | `src/core/import/expenses.ts:260-281` | `parseBudgets` assumes the header is row 0 and still emits groups with all-zero monthly budgets when no month columns are detected; validation only checks group count. | `monthCols = detectMonthColumns(matrix[0] ?? [])`; the row loop pushes groups regardless, so a title/offset header silently produces zero budgets. | Find the header row (as `parseRevenue` does) or emit an error/warning when `monthCols.length === 0`. |
| MEDIUM | `src/core/import/debt.ts:19-29` | `parseDebtDate` special-cases `MM/YYYY` but not `YYYY-MM`; a `YYYY-MM` string falls through to `new Date(value)` (UTC) and is read with local getters, shifting to the previous month in negative-offset zones. | Only `^(\d{1,2})[/-](\d{4})$` is handled before `new Date`; local `getFullYear/getMonth` then build the `YYYY-MM` key. | Add an explicit `^(\d{4})-(\d{2})$` branch (or parse date strings in UTC) and add a round-trip test. |
| MEDIUM | `src/core/import/indicators.ts:171-176` | Indicator cells use `Number(raw)`; pt-BR text decimals (comma) become `NaN` and are silently dropped, so an all-text column yields missing history without a diagnostic. | `if (!Number.isFinite(Number(raw))) return;` drops locale-formatted numeric strings instead of parsing or warning. | Reuse `toNumber`/a locale-aware parse, or emit a diagnostic for non-numeric cells. |
| MEDIUM | `src/core/import/delinquency.spec.ts`, `src/core/import/orchestrate.spec.ts` | No test covers the 1000-row block cap (`delinquency.ts:82-89`) or the `duplicate-source` warning (`orchestrate.ts:283-289`), both called out as fixes in this change. | Grep finds no spec referencing `delinquency-block-too-large` or `duplicate-source`; orchestrate specs cover merge/suppression but not overlap warning. | Add a cap test (over-limit block errors and blocks import) and a two-workbook overlap test asserting the warning. |

### LOW

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| LOW | `src/core/import/indicators.ts:178` | History timestamps use `new Date(y, m-1, d).toISOString()`, so the stored ISO value depends on host timezone; the synthetic golden hardcodes the São Paulo offset. | Local midnight → UTC ISO; a different browser TZ shifts the date. | Emit a deterministic date (e.g., date-only or `...T00:00:00.000Z`) and keep domain parsing TZ-independent. |
| LOW | `src/core/import/sheet-matching.ts:5` | Punctuation stripping covers only `%*()/._-`; commas, colons, `&`, `+`, quotes are not removed, so “punctuation-insensitive” is incomplete. | `.replace(/[%*()/._-]+/g, " ")`. | Strip a broader punctuation class or use a Unicode punctuation regex. |
| LOW | `src/core/import/orchestrate.ts:319-324` | Only `*-sheet-missing` codes are suppressed; `revenue-sheet-empty`/`revenue-invalid` warnings still surface when another workbook supplied revenue. | `missingEntitySatisfied` switch lists only missing-sheet codes. | Extend suppression to empty/invalid warnings for entities already merged. |
| LOW | `src/core/import/creditors.ts:24-33` | `canonicalCreditorName` rebuilds the normalized alias map on every row; consolidation repeats this per creditor. | `normalizedAliases(aliases)` is called inside `canonicalCreditorName`. | Build the map once in `consolidateCreditorRows` and pass it down. |
| LOW | `src/core/import/revenue.ts:48-53`, `expenses.ts:53-58`, `delinquency.ts:31-34`, `indicators.ts:150-153`, `debt.ts:47-50` | Workbook-to-matrix conversion is duplicated across parsers. | Repeated `sheet_to_json` with the same options. | Extract one shared `matrixFor(workbook, sheetName)` helper in the slice. |
| LOW | `src/types/import.ts:11-17,33` | `importFileSchema`/`ImportFile` and `ParserError` are exported but unused in this change. | No references outside the definition. | Remove or defer until the import panel needs them. |
| LOW | `src/core/import/delinquency.ts:69,73` | `startsWith("total")`/`startsWith("media")` can drop legitimate creditor names beginning with those words. | Prefix checks act as block terminators. | Match exact normalized tokens or require numeric totals in the expected columns. |
| LOW | `tests/golden/README.md:4,34` | Docs say synthetic workbooks are committed as `*.synthetic.xlsx` and show `@/tests/helpers/golden`, but the synthetic workbook is generated in-memory and `@` maps to `src/`. | `tests/helpers/import-workbook.ts` builds the workbook; the alias in `vitest.config.ts` is `@ → src`. | Update the doc to reference the helper and the real relative import. |

## Parity notes

Passed:

- Pure core: no React/Next/browser/Node imports; only `@/core/format`, `@/core/domain`, `@/types`, and pinned `xlsx`. Boundary config allows `core → core/core-format/types`.
- Contracts leaf: `src/types/import.ts` imports only other type modules and stays Zod + `z.infer`.
- All-or-nothing: parse and validation errors return `{ ok: false }` before exposing data; success is re-validated with `importedDataSchema`.
- No writer/persistence in core: orchestration returns data only and does not mutate inputs or touch `localStorage`.
- Fuzzy matching, serial `46143`→May, 2026 Date/ISO/BR/month-name forms, and out-of-year rejection are covered.
- Delinquency object creditors, first-wins duplicate months, zero-row skip, MEDIA/total handling, and the block-cap diagnostic exist.
- Revenue two-block dynamic channels, explicit-total precedence, null target months, legacy fallback, and target-only months not unlocking active months are handled.
- Expenses total-row reconstruction with the >1 warning, column-N annual budget, five indicator definitions with 2026/today filtering, and N-institution debt with `|total−sum|>1` rejection are present.
- Warnings use pt-BR phrasing and are deduplicated; missing-sheet suppression across workbooks and audit/metadata fields work.
- Active months are the calendar prefix from actual expense/revenue only, with the January fallback.
- Privacy: default creditor aliases are synthetic; no real workbook/private capture is referenced by committed specs; the private parity test skips when absent; `.gitignore` protects private fixtures/goldens.

Pending manual checks (legacy file unavailable to this reviewer):

- Exact legacy warning strings for total mismatch, revenue/target drift, missing-month data, and atypical indicator change.
- Real header-row assumptions for `Soma por categoria`, `Orçamentos`, and `Indicadores` (whether title/offset rows exist), which affects the MEDIUM budget finding.
- Whether indicator history should honor the filename `cutoff` rather than the caller `today`; the spec says “supplied cutoff” while design/tasks say `today`.
- Whether the ignored `Soma por categoria` total row includes financing movements; the comparison filters them via `isManagerialExpenseCategory`, so a persistent warning could fire.
- Non-aliased creditor consolidation is case/accent-sensitive; confirm legacy behavior.
- Budget rows with invalid labels are silently skipped, not counted as a warning; confirm legacy behavior.
- 6+H private-capture parity is unverified here because `tests/golden/private/import-private.json` is absent.

Deterministic checks were taken as reported (`pnpm verify` passing: 141 passed, 1 skipped); this review is read-only and did not re-run commands.
