# Review Quality — migrate-page-revenue-expenses

- Change: `migrate-page-revenue-expenses`
- Date: 2026-12-09
- Checks: `pnpm typecheck` PASS; `pnpm lint` PASS; `pnpm test` PASS (368 passed, 1 skipped); `pnpm build` PASS
- Verdict: PASS

---

# Frontend Review — `migrate-page-revenue-expenses`

**Verdict: PASS**

**BLOCKER status: none.** **HIGH status: none.** Only the manual parity
checklist (task 6.5) remains pending before archive.

## Summary

The change replaces the `despesas` placeholder with a container/blocks
composition that reads through `state → hook` and keeps UI imports to
`core/format` plus `ChartCanvas`. The review found three HIGH issues in the first
pass — KPI note suffixes, the awaiting-revenue expense-growth cell, and
fabricated empty-range diagnostics — plus two MEDIUM and several LOW items. All
HIGH and MEDIUM findings were fixed and covered by tests: `executive.partialSuffix`
is appended to the result/efficiency notes, the comparison table renders
“Aguardando faturamento” for the expense-growth cell of a no-revenue month,
empty ranges produce no diagnostics, raw filter indexes are clamped against the
active-month options after an import, and the global equilibrium projection is
documented explicitly. The additive `ChartCanvas` `dash` option is covered by a
focused dataset test and does not regress Início/Inadimplência.

## Findings

| Severity | File:line                                                                                                                                                                                                                                | Problem                                                                                                               | Evidence                                                          | Fix                                                                                                                            |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| LOW      | `src/blocks/revenue-channels/revenue-channels.tsx:64`; `src/blocks/revenue-expenses-filters/revenue-expenses-filters.tsx:82`; `src/blocks/expense-diagnostics/expense-diagnostics.tsx`; `src/blocks/revenue-compare/revenue-compare.tsx` | Spreadsheet-derived labels are not stripped of bidi/control characters (display spoofing only; React escapes markup). | Names flow from channel/DRE/category strings into JSX text nodes. | Optional import-boundary hardening; tracked in the security report.                                                            |
| LOW      | `src/blocks/revenue-compare/revenue-compare.tsx:208`                                                                                                                                                                                     | The accumulated-shortfall sentence says “Nos meses comparáveis” while using full-period expense, matching legacy.     | Legacy uses `totalExpenseSelected = sum(rows.map(expense))`.      | Intentionally unchanged for parity; manual check should confirm the legacy wording is acceptable with awaiting-revenue months. |

All fixed findings (kept for traceability):

- HIGH KPI partial suffix → `executive.partialSuffix` + block append + test.
- HIGH awaiting expense-growth cell → table renders waiting text + strengthened test (4 occurrences: 3 cells + pill).
- HIGH fabricated empty diagnostics → `expenseVolatility` null guard + state guard + tests.
- MEDIUM reversed-select desync → selects bind to raw state, normalized range used only for analysis; raw indexes clamped to valid options.
- MEDIUM DRE vs projection → documented as intentional legacy-global in `spec.md`/`design.md`; state test pins it.
- LOW `expenseCategoryTotals` duplication → delegates to `buildCategoryTotals`.
- LOW odd-length trend → test added (`[100, 120, 140]` → 0.181818).
- LOW previous comparable month → domain field added, consumed by the block, asserted in the domain spec.
- LOW DRE options → fed from managerial groups.
- LOW month-option value semantics → spec corrected to active-list positions (legacy `populateMonthSelect`).
- LOW dash mapping → `buildDatasets` exported and tested for line/bar with and without `dash`.

## Parity notes

Verified by code/spec review and the deterministic suites:

- Tab wiring: `AppShell` renders `RevenueExpensesPage` for `despesas`; other tabs keep their pages/placeholder; default tab is `despesas`.
- Filters: active-month options/defaults, `"Todos os grupos"` + sorted managerial DREs, reversed range normalized ascending, DRE scoping of comparison/trend/diagnostics, revenue/targets unaffected, financing cash movements excluded.
- Executive KPIs: comparable-revenue base, full-period expense, result/efficiency formulas, `"Aguardando"` branches, suffix on all applicable notes, zero/one-decimal formatting.
- Comparison panel: per-month ratio/efficiency/growth guards, highlight order/values, pill branches, insight order/levels, partial labels, two-decimal currency, awaiting/empty states.
- Channels: target/no-target column sets, shares, attainment/difference, spanning empty row.
- Expense trend and diagnostics: moving average, colors/axes, four cards, threshold branches, partial-reading suffix, empty-range suppression.
- Equilibrium: deterministic current month, 40/60 base, observed pace, projected result/deficit, future distribution, daily curves, December/no-history edges, global managerial expense set.
- Architecture/boundaries: `core/domain` remains React/Next-free; UI imports only `core/format` and `ChartCanvas`; state imports domain; hook imports state; no direct `localStorage`.
- Charts: all three render through client-only `ChartCanvas`; static markup exposes labeled canvases; Chart.js loads only in `useEffect`.

Pending (task 6.5, manual):

- Exact legacy subtitles/labels/colors/tone thresholds side-by-side.
- Chart visuals (axes, legends, dashed forecast/required styling, tooltips).
- Mixed partial month end-to-end and import refresh (including a shrinking `activeMonths` list).
- Empty diagnostics copy versus the legacy empty state.
- Global equilibrium under a selected DRE and the legacy “Modal orçamentária” curve semantics.

Limitation: `legacy/**` is gitignored and was not readable by the automated
reviewer environment; exact copy/visual parity therefore remains the manual task.
