# Quality Review

- Change: migrate-core-domain
- Date: 2026-12-01
- Checks: typecheck PASS, lint PASS, test PASS (76 tests / 14 files), build PASS
- Verdict: PASS

## Summary
The change delivers the Zod contracts, pure `src/core/domain` modules, health rules, synthetic golden, and formatter parity, and the supplied deterministic checks are green (typecheck, lint, 76 tests/14 files, static build). Spec scenarios for month selection, expense classification, revenue, comparison, budget, delinquency, pricing, debt, indicators, and health are covered by colocated specs plus the synthetic golden. Layer boundaries and core purity are respected, and the `domain` lint disambiguation is documented. Remaining findings are two zero/edge-case ratio-semantics risks and two maintainability guards; none is a BLOCKER/HIGH, so the change is archiveable once the manual legacy checks below are completed.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| MEDIUM | src/core/domain/revenue.ts:116-119 | Revenue growth is suppressed when the current month has zero revenue, while expense growth is not; a full revenue drop reports `null` instead of `-1`. | `revenueGrowth` requires `hasRevenue && previousRevenue > 0`; `expenseGrowth` only checks `previousMonth && previousExpense > 0` (lines 120-123). The spec says growth is null only when the previous value is absent/zero (domain-calculations spec line 41). | Compute `revenueGrowth` whenever `previousRevenue > 0` (mirroring `expenseGrowth`), or confirm the legacy guard; add a positive-then-zero revenue case. |
| MEDIUM | src/core/domain/budget.ts:71-74,151 | Zero-budget ratio fields fabricate values: `execution` becomes 0 and `latestDeviation` becomes the raw actual amount. | `execution = safeDivide(totalActual, totalBudget)`, `latestDeviation = safeDivide(latestActual - latestBudget, latestBudget || 1)`, and `projectedExecution = safeDivide(projected, budget)`. With a zero budget, `latestDeviation` equals the actual amount (a nonsensical pseudo-percentage) rather than null; design §4 says ratio-style fields guarded with `> 0` stay null. | Guard `budget > 0` / `latestBudget > 0` and return null, or document the legacy zero semantics; add zero-budget tests. |
| LOW | src/core/domain/expenses.ts:80-108 | `buildCategoryTotals` and `buildGroupTotals` do not apply the financing-movement exclusion; they aggregate whatever groups they receive. | Neither function calls `isManagerialExpenseCategory`; `buildGroupTotals` receives `DreMonthlyGroup`, which lacks `category`, so it cannot filter. The spec frames these as managerial expense aggregation (domain-calculations spec lines 51-56). | Document that callers must pass `filterManagerialExpenseGroups` output, or accept categorized groups and filter internally so later pages cannot rank debt-principal/revolving movements as expenses. |
| LOW | src/core/domain/budget.ts:55-59 | An internal `MonthRange` is built with calendar indices in `start`/`end`, contradicting the documented active-list-index invariant. | `groupActualForRange(..., { start: monthIndex, end: monthIndex, months: [month] })` uses `monthIndex = MONTHS.indexOf(month)`; design §3 says `start`/`end` stay active-list indices while calculations resolve month names. Only `months` is read today, so no current bug, but the invariant is broken. | Use a months-only helper for internal calls, or keep `start`/`end` as active-list positions. |

## Parity notes

Passed checks:
- Contracts: valid revenue/delinquency/expense/budget/indicator/debt payloads parse; 12-slot arrays reject wrong lengths; non-finite numbers reject; positional delinquency creditors reject; contracts stay in `src/types` with no upward imports and no persistence envelope.
- Month selection: reversed indices normalize; months stop at the supplied active list.
- Expenses: financing cash movements excluded accent/case-insensitively; interest, tariffs, IOF, and fines retained; ranking descending; concentration null on zero total; non-prefix active lists map to calendar slots.
- Revenue: missing revenue → 0, missing target → null; target detection; channel aggregation and inclusion rule; comparison ratio/efficiency; comparable totals use only positive-revenue months.
- Budget: execution/deviation, pace projection, closed-month fallback, negative budget clamp, indicator/explicit/month-end cutoff resolution.
- Delinquency: empty/zero-deposit months null; creditor aggregation; recurring detection at 3 months.
- Pricing: fixed allowlists, `Despesas com Pessoal` excluded from "other", period totals/averages, and the new non-prefix active-list case.
- Debt: debt service is only revolving + principal + `Juros sobre Empréstimos`; tariffs/IOF/generic interest/fines stay out; pressure/coverage null without revenue; all twelve rows.
- Indicators/health: status boundaries, history sort, monthly close/average, month-end fallback, empty indicator → `Sem dado`, `pctChange`, solvency normalization, delinquency risk thresholds, debt health, weak-month blocking, and new-debt eligibility.
- Formatters: currency/detailed currency/percent/number/compact parity with normalized non-breaking spaces.

Manual checks still pending (legacy HTML was not present in this reviewer workspace, `legacy/` is empty):
- Side-by-side legacy confirmation of the two MEDIUM edge cases above (zero-current-revenue growth; zero-budget execution/deviation/projected execution).
- `normalizeIndicatorHistory` falls back to monthly `values` only when `history.length === 0`; if history is present but has no valid points, the fallback is skipped (src/core/domain/indicators.ts:36-49). Confirm this matches legacy.
- `DEBT_WARNING_PRESSURE = 0.1` and the resulting `warning` debt status (src/core/domain/health.ts:11,106-110) are not described in design §6 or the health spec; confirm they are legacy-derived.
- Unverified legacy label wording in `managerialTrend` (`Estável`, `Sem melhora`, `Na faixa`, `Atenção`) and `indicatorTargetStatus` (`Folga de liquidez`, `Meta não definida`), plus `indicatorMonthLabel` output.
- `investmentBudget` matching uses `item.category || item.dre` (src/core/domain/debt.ts:76); confirm real investment budget groups are keyed by `category` as design §8 assumes.
- `budgetCutoffDate` treats an explicit cutoff equal to `today` but later in the day as future when `today` is constructed at midnight; confirm the shell supplies a time-of-day `today`.
