## Why

The legacy dashboard reads five spreadsheets through DOM-bound `parse*Workbook()`
functions that mutate global `appData` and `ACTIVE_MONTHS` as they go. Nothing is
tested, a partial failure can leave the dashboard half-updated, and the import
UI (change 5), the app shell (change 4), and the debt page (change 12) cannot be
built against it. Porting parsing, validation, and month recalculation into the
pure core layer now gives those changes a tested, deterministic import path.

## What Changes

- Add a pure `src/core/import` slice with:
  - `findSheet()` and month/date detection helpers, including the legacy serial
    date (`46143`) and Date/ISO/BR-text parsing for 2026.
  - Five parsers: delinquency (`GERAL 2026` / `% de Inadimpencias`), revenue
    (v22+ two-block matrix with a legacy-layout fallback), expenses/budget/
    indicators (`Soma por categoria`, `Orçamentos`, `Indicadores`), and debt
    (`Gestão de Endividamento`, generalized to N institutions).
  - Creditor name canonicalization/aliasing and row consolidation.
- Add import orchestration: merge parsed workbooks, validate the minimum
  structure, build consistency warnings, and apply all-or-nothing. A failed
  validation or parse SHALL leave the previous data untouched.
- Add `recalculateActiveMonths()`: a month is analyzable only when it has actual
  expense or revenue movement; budget, targets, indicators, and delinquency do
  not unlock a month.
- Extend `src/types/import.ts` with the parser output, warnings, and audit
  contracts needed by the import panel (change 5) and persistence (change 4).
- Prove parity against golden data derived from the legacy parsers, using
  synthetic fixtures in git and optional private captures for spot checks.
- Explicit non-goals: no React component, import panel, provider, reducer, seed,
  localStorage, or persistence envelope (changes 4 and 5); no debt projection
  page; no new categories, thresholds, or product behavior.

## Capabilities

### New Capabilities
- `spreadsheet-parsing`: accent/case/punctuation-insensitive sheet matching, 2026
  month and date detection, creditor canonicalization, and the five workbook
  parsers including revenue's v22+ layout and legacy fallback.
- `import-orchestration`: all-or-nothing multi-workbook import, minimum-structure
  validation, reconciliation warnings, import/audit metadata, and
  `ACTIVE_MONTHS` recalculation from actual movements only.

### Modified Capabilities

## Impact

- New code: `src/core/import/` modules (`sheet-matching`, `dates`,
  `creditors`, `delinquency`, `revenue`, `expenses`, `indicators`, `debt`,
  `validate`, `orchestrate`, `active-months`) with colocated `*.spec.ts`, plus a
  barrel re-exported from `src/core/index.ts`.
- Extended contracts: `src/types/import.ts` for parse results, diagnostics,
  reconciliation, and audit metadata.
- Tests: synthetic workbook/golden fixtures under `tests/golden/` and
  `tests/fixtures/`; private captures stay ignored. No real workbook is committed.
- Unchanged: `src/app`, UI layers, state/provider, persistence envelope, and
  dependencies (SheetJS 0.20.3 and Zod 4.6.7 are already pinned).
- Privacy: parsing is pure and receives already-read workbook bytes; no browser
  `FileReader` or Node `fs` lives in `src/core`.
