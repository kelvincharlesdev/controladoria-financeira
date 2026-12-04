## Context

Change 3 of the migration roadmap. Change 2 delivered the pure `src/core/domain`
calculations and the Zod entity contracts. The import UI (change 5), the app shell
(change 4), and the debt page (change 12) all need a tested import path, but the
legacy parsers live inside DOM-bound `parse*Workbook()` functions that read
`workbook`, write global `appData`, and recalculate `ACTIVE_MONTHS` inline.

Constraints:

- `src/core/` is pure TypeScript: no React, Next, Node, browser globals, JSX, or
  dynamic imports. ESLint enforces this.
- `src/types/` is the leaf contract layer: Zod schemas and `z.infer` types,
  importing only other `src/types` modules.
- Year is fixed to 2026; month-indexed arrays have twelve slots.
- SheetJS 0.20.3 and Zod 4.6.7 are already pinned. No new dependency.
- Real workbooks (`planilhas/`, `tests/fixtures/private/`) and private golden
  captures are never committed or bundled.
- Parity tolerance is `1e-6`; parsing may differ only where documented (debt
  5+G generalization) and must match the legacy 6+H capture.

## Goals / Non-Goals

**Goals:**

- Reproduce the five legacy parsers as pure, testable functions.
- Return structured diagnostics with the legacy pt-BR warnings.
- Merge, validate, and expose an all-or-nothing import result without applying it.
- Recalculate active months from actual expense or revenue movement only.
- Extend `src/types/import.ts` with the parse result, diagnostics, and audit
  contracts that changes 4 and 5 consume.
- Prove parity with synthetic committed fixtures and optional private captures.

**Non-Goals:**

- Import panel, file picker, `FileReader`, toast, or any React/DOM code.
- `AppData` envelope, provider/reducer, seed, localStorage, v11→v12 migration.
- Persisting the result or deciding when to save; change 4 owns that.
- Debt projection page rendering; change 12 owns it.
- New categories, thresholds, product behavior, or "Baixar HTML revisado".

## Decisions

### 1. New `src/core/import` slice with focused modules

Add `sheet-matching.ts`, `dates.ts`, `creditors.ts`, `delinquency.ts`,
`revenue.ts`, `expenses.ts`, `indicators.ts`, `debt.ts`, `validate.ts`,
`orchestrate.ts`, `active-months.ts`, and an explicit `index.ts` barrel
re-exported from `src/core/index.ts`.

Rationale: mirrors the legacy `parse*Workbook` grouping, keeps each parser
reviewable, and lets changes 4/5 import a single barrel. Alternatives: one large
`import.ts` (poor reviewability); a subfolder per parser (overkill).

### 2. Parsing receives bytes; the caller owns file reading

The public entry point is `importWorkbooks(inputs, options)` where
`inputs: { name: string; data: ArrayBuffer | Uint8Array }[]` and `options`
supplies `now`/`today`, an optional cutoff, and optional creditor aliases. Core
calls `XLSX.read(data, { type: "array", cellDates: true, cellHTML: false,
cellFormula: false })` and never touches `File`, `FileReader`, `fs`, `window`, or
`document`. Options are validated with the Zod schema before use; inputs are
capped at 10 workbooks, 50 MB each, 50 sheets, and bounded row/column/cell
ranges, and unreadable/empty workbooks fail with a `workbook-unreadable`
diagnostic so all-or-nothing holds.

Rationale: keeps core pure and testable with Node-read buffers while the import
panel (change 5) does the browser file reading. Alternatives: pass an XLSX
`Workbook` into core (leaks a third-party type into the contract and pushes
reading into UI anyway); read files in core (forbidden by the boundary policy).

### 3. Parsers return diagnostics instead of throwing

Each parser returns `{ data, diagnostics }`; fatal problems are captured as
`error` diagnostics rather than exceptions. The legacy debt parser throws, but
the orchestrator converts those into errors so the result is uniform and the UI
can render them.

Rationale: one shape for success and failure, easier to aggregate across
workbooks, and it keeps the all-or-nothing contract explicit. Alternatives:
throw and catch at the boundary (loses per-sheet context and mixes control flow).

### 4. Date handling is deterministic

`monthIndexFromValue` ports the legacy logic (Date, serial > 30000 via
`XLSX.SSF.parse_date_code`, ISO, BR text, full/short month names) and never calls
`new Date()` for "now". Indicator "today" and import timestamps are supplied by
the caller as `options.today` and `options.now`. Filename cutoff parsing stays in
the orchestrator and is deterministic from the input names.

Rationale: the core lint forbids host globals and golden tests need stable
results. The shell (change 4) and import panel (change 5) supply the real clock.
Alternatives: default to `Date.now()` inside core (non-deterministic, lint
violation).

### 5. Creditor canonicalization as a pure helper

`canonicalCreditorName` and `consolidateCreditorRows` port the alias mapping and
summing behavior. The committed default alias map uses synthetic placeholders;
the real name table is private configuration supplied through
`ImportOptions.creditorAliases` (the import panel/shell owns loading it). The
helper accepts a `Map` or record and never exposes prototype keys. Consolidation
preserves first-seen order, matching the legacy `Map` iteration.

Rationale: delinquency parity depends on names, not just amounts, but real
creditor identities must not be committed. Keeping the mapping injectable lets
local/private parity use the real table while the repository stays clean.
Alternatives: hardcode the real table (privacy leak); inline in the parser
(harder to test and reuse).

### 6. Revenue keeps both layouts behind one result

`parseRevenue` tries the v22+ two-block layout (two or more `Mês … Total`
headers, dynamic channels, target columns matched by normalized name) and falls
back to `parseRevenueLegacy` (monthly blocks plus the `CANAIS DE VENDA E METAS`
goal block and the fixed channel aliases). `hasTargets` follows the legacy
per-layout rule: two-block uses target-row presence, while the simple matrix uses
non-zero target totals. Both emit the same `Revenue` contract
plus `sourceLayout`, reconciliation, and target-mapping metadata.

Rationale: the spec allows either layout; the UI must not branch on layout.
Alternatives: only support v22+ (breaks older workbooks); only legacy (drops
dynamic channels).

### 7. Expense actual is reconstructed, budget annual is column N

`parseExpenses` reads `Soma por categoria`, ignores the sheet `Total` row, builds
per-category `actual`, reconstructs `budgetActualGroups` by `dre`, and compares
the ignored total against the reconstructed managerial total within 1 for
warnings. `parseBudgets` reads `Orçamentos` with category in column A, months from
the header, and the annual budget from column 13 (N), ignoring the `TOTAL` group.

Rationale: this is the audited v17 behavior; using the sheet total would let a
bad formula silently change the dashboard. Alternatives: trust the total row
(rejected by the legacy audit).

### 8. Indicators match by normalized source name

`parseIndicators` uses the five legacy definitions (`liquidez corrente/seca/
imediata/geral`, `grau de solvencia`) with their min/max/formula, matches rows by
normalized inclusion of the source key, stores twelve-slot values, and builds
history from 2026 dates at or before `today`. Missing or future measurements are
skipped, not zeroed.

Rationale: preserves the legacy display and avoids inventing data. Alternatives:
match by row index (fragile to reordering).

### 9. Debt is generalized to N institutions with legacy parity

`parseDebt` finds the header row with Santander in column B, reads N institution
names from column B up to the column whose header contains `Total`, reads each
month's values and total, and rejects a month when `|total − sum| > 1`. The
legacy 6-institution capture is just N=6. A missing header or no valid month is a
fatal error.

Rationale: the roadmap explicitly asks for 5+G while keeping 6+H parity.
Alternatives: hard-code six columns (fails the new layout); infer N from row
length (ambiguous).

### 10. Orchestration is pure and does not apply

`importWorkbooks(inputs, options)` parses each workbook, merges in the legacy
order (`delinquency`, then financial, then optional debt), validates, builds
warnings and metadata, recalculates active months, and returns
`ImportResult<ImportedData>`. It never mutates caller data. Later workbooks win
for overlapping entities and emit a `duplicate-source` warning; missing-sheet
warnings are suppressed once another workbook supplied that entity. The
state/provider (change 4) applies the payload only when `ok: true`.

Rationale: matches the spec's all-or-nothing rule while keeping core free of
state. Alternatives: have core write `AppData` (couples core to persistence).

### 11. Contracts live in `src/types/import.ts`

Extend the existing file with `importDiagnosticSchema` usage and new schemas for
the parsed payload (`importedDataSchema`), reconciliation entries, audit metadata,
and the `ImportOptions`. The `ImportResult<TData>` union stays. No XLSX types leak
into contracts.

Rationale: `src/types` is the leaf contract layer and change 4 composes `AppData`
from these entities. Alternatives: local interfaces in `src/core/import`
(duplicates contracts and blocks the persistence change).

### 12. Parity harness: synthetic committed + optional private

Commit synthetic workbooks under `tests/fixtures/` (built in a test helper with
`XLSX.write`, or small committed `.xlsx` files) and expected JSON under
`tests/golden/*.synthetic.json`. Cover the v22+ and legacy revenue layouts, the
delinquency blocks, expense/budget/indicator sheets, a 5-institution debt sheet,
and a 6-institution debt sheet. Add a private-capture parity test guarded by file
existence so CI passes without `tests/golden/private/`.

Rationale: the foundation is unit-only and CI has no real data. Alternatives:
require private captures (breaks CI and risks leaking data).

### 13. Warnings preserve legacy phrasing

Consistency warnings reuse the legacy Portuguese strings (revenue/target
reconciliation, expense-without-revenue, missing delinquency/indicator, atypical
indicator change). Diagnostics are deduplicated with a stable order: parse
warnings first, then consistency warnings, then `Set`-deduplicated.

Rationale: the import panel must display the same messages as the legacy page.
Alternatives: new English messages (breaks parity).

## Risks / Trade-offs

- [XLSX library behavior differs between Node and browser] → Parse only from
  bytes with `type: "array"` and `cellDates: true`; cover Date, serial, ISO, and
  BR text in tests.
- [SheetJS 0.20.3 parsing untrusted workbooks] → Local single-user app; read
  numbers and text only, never evaluate formulas or HTML; keep the official
  tarball and do not add another parser.
- [Debt 5+G generalization diverges from legacy 6+H] → Keep N=6 as a tested case
  and document the generalization as the only intentional divergence.
- [Floating-point drift in summed totals] → Keep the legacy `sum`/`value || 0`
  semantics and compare with `1e-6`; debt mismatch tolerance stays 1.
- [Ambiguous duplicate month blocks] → Keep the first block per month, matching
  the legacy `Map` behavior.
- [Synthetic fixtures drift from real sheets] → Keep an optional private-capture
  parity test and a short capture note; never commit real data.
- [Scope creep into persistence or UI] → Orchestration returns data only; no
  `AppData`, provider, localStorage, or React in this change.

## Migration Plan

1. Extend `src/types/import.ts` with the parse result, diagnostics, audit, and
   option contracts.
2. Add `src/core/import` helpers (`sheet-matching`, `dates`, `creditors`).
3. Add the five parsers with colocated specs.
4. Add `validate`, `orchestrate`, and `active-months` with colocated specs.
5. Add the barrel and re-export from `src/core/index.ts`.
6. Add synthetic fixtures/golden and the optional private parity test.
7. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.
8. Run `/opsx-review` and attach `review-quality.md` and `review-security.md`.

Rollback: delete the new `src/core/import` files, revert the `src/types/import.ts`
and barrel edits, and remove the new fixtures. Nothing consumes the slice yet, so
no runtime state is affected.

## Open Questions

- Should `importWorkbooks` accept a single merged workbook or a list of workbooks?
  Decision: a list, because the legacy import merges several files and the debt
  sheet may come from a separate file.
- Should active months be returned by the orchestrator or computed separately?
  Decision: both — the orchestrator includes them for convenience, and the pure
  `recalculateActiveMonths` stays exported for the shell to recompute after any
  data change.
