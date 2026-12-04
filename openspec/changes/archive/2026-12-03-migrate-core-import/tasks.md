## 1. Import contracts

- [x] 1.1 Extend `src/types/import.ts` with `importOptionsSchema` (`now`, `today`, optional `cutoff`), reconciliation entry schemas, audit metadata schema, and the `ImportedData` schema composed from the existing domain entity schemas
- [x] 1.2 Add parse-result types (`ParserResult`, `ParserDiagnostic`, `ParserError`) and an `importWorkbooks` result type that reuses `ImportResult<ImportedData>`
- [x] 1.3 Add colocated contract specs proving valid parse payloads parse, required fields reject when missing, and no XLSX types leak into contracts
- [x] 1.4 Re-export the new import contracts from `src/types/index.ts`

## 2. Parsing primitives

- [x] 2.1 Add `src/core/import/sheet-matching.ts` with `sheetKey` and `findSheet` matching the legacy accent/case/punctuation/connective normalization and exact-then-inclusion lookup
- [x] 2.2 Add `src/core/import/dates.ts` with `monthIndexFromValue` (Date, serial, ISO, BR text, full/short month names) and `detectMonthColumns`, returning `-1` for out-of-year or unrecognized values
- [x] 2.3 Add `src/core/import/creditors.ts` with the alias table, `canonicalCreditorName`, and `consolidateCreditorRows` preserving first-seen order
- [x] 2.4 Add colocated specs for cosmetic sheet-name matches, the serial `46143` resolving to May, 2026 text/date forms, out-of-year rejection, alias mapping, and duplicate summing

## 3. Delinquency parser

- [x] 3.1 Add `src/core/import/delinquency.ts` parsing `GERAL 2026` with a `% de Inadimpencias` fallback, detecting month blocks via the `Credor | Depositado | Devolvido` header
- [x] 3.2 Read creditors until `Total` or the first blank after a creditor, skip zero/zero rows, consolidate by canonical name, and keep the first block per month sorted chronologically
- [x] 3.3 Add colocated specs for a parsed month, duplicate-month first-wins, zero-movement skipping, and missing-sheet warning

## 4. Revenue parser

- [x] 4.1 Add `src/core/import/revenue.ts` detecting two or more `Mês … Total` header rows and reading dynamic channels between them
- [x] 4.2 Match target columns by normalized channel name, use explicit total when non-zero else the channel sum, keep null targets for months without a target row, and emit reconciliation and target-mapping metadata
- [x] 4.3 Implement the legacy-layout fallback with the fixed channel aliases and the `CANAIS DE VENDA E METAS` goal block
- [x] 4.4 Add colocated specs for an extra dynamic channel, explicit-total precedence, missing-target null, `hasTargets`, and legacy fallback parity

## 5. Expense, budget, and indicator parsers

- [x] 5.1 Add `src/core/import/expenses.ts` parsing `Soma por categoria` into expense groups and reconstructed `budgetActualGroups`, ignoring the sheet total and warning when the ignored total differs by more than 1
- [x] 5.2 Parse `Orçamentos` into budget groups with header months, column N annual budget, and the `TOTAL` group ignored
- [x] 5.3 Add `src/core/import/indicators.ts` matching the five legacy definitions by normalized source name, building twelve-slot values and 2026 history at or before `today`
- [x] 5.4 Add colocated specs for total-row reconstruction, invalid-label counting, annual-budget column N, indicator matching, and future/out-of-year measurement skipping

## 6. Debt parser

- [x] 6.1 Add `src/core/import/debt.ts` finding the Santander header in column B and reading N institutions from B up to the column whose header contains `Total`
- [x] 6.2 Read month values and totals, reject a month when `|total − sum| > 1`, format months as `YYYY-MM`, and sort chronologically
- [x] 6.3 Emit fatal diagnostics for a missing header or no valid month instead of throwing from the parser
- [x] 6.4 Add colocated specs for the 5-institution layout, the 6-institution legacy layout, inconsistent-total rejection, and missing-header rejection

## 7. Validation and orchestration

- [x] 7.1 Add `src/core/import/validate.ts` requiring non-empty expense, budget, budget-actual, indicator, delinquency, and revenue data plus valid category labels and duplicate-free normalized budget keys
- [x] 7.2 Add consistency warnings for revenue/target reconciliation beyond `max(1, |total| × 0.001)`, expense months without revenue/delinquency/indicators, and atypical indicator changes (≥ 80% or zero)
- [x] 7.3 Add `src/core/import/orchestrate.ts` merging workbooks in legacy order, parsing every input, and returning `{ ok: false, errors }` without data on any failure
- [x] 7.4 Build deterministic metadata: source names, supplied import time, `YYYYMMDD` filename cutoff with fallback, deduplicated warnings, and the audit block (expense source, row counts, revenue months/channels/layout, indicator last date)
- [x] 7.5 Add `src/core/import/active-months.ts` recalculating the calendar prefix from non-zero actual expenses or revenue only, defaulting to `["Janeiro"]` when empty
- [x] 7.6 Add colocated specs for all-or-nothing failure, each validation rule, warning phrasing/dedup, filename cutoff, audit fields, and active-month unlocking

## 8. Public surface and parity

- [x] 8.1 Add `src/core/import/index.ts` explicit barrel and re-export it from `src/core/index.ts`
- [x] 8.2 Add synthetic workbooks/fixtures covering the v22+ and legacy revenue layouts, delinquency blocks, expense/budget/indicator sheets, and 5- and 6-institution debt sheets
- [x] 8.3 Add `tests/golden/import.synthetic.json` with expected parse, validation, warning, metadata, and active-month outputs
- [x] 8.4 Add an import parity spec comparing results with `expectDeepClose` and asserting no private fixture is required
- [x] 8.5 Add an optional private-capture parity test guarded by file existence under `tests/golden/private/`
- [x] 8.6 Confirm no real workbook, private fixture, or private capture is referenced by committed tests

## 9. Verification and review

- [x] 9.1 Run `pnpm typecheck` with zero errors
- [x] 9.2 Run `pnpm lint` with zero warnings and confirm the core boundary and globals rules pass
- [x] 9.3 Run `pnpm test` and confirm all import, contract, and parity specs pass
- [x] 9.4 Run `pnpm build` and confirm the static export succeeds
- [x] 9.5 Run `/opsx-review` and attach `review-quality.md` and `review-security.md` (both PASS)
