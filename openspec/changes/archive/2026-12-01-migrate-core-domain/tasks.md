## 1. Domain contracts

- [x] 1.1 Add `monthlyArraySchema`, `monthNameSchema`, and `finiteNumberSchema` helpers in `src/types/domain-common.ts`
- [x] 1.2 Add `revenueSchema` and inferred `Revenue` types in `src/types/revenue.ts`
- [x] 1.3 Add `delinquencySchema` with object creditors in `src/types/delinquency.ts`
- [x] 1.4 Add `expenseGroupSchema` in `src/types/expenses.ts` and `budgetGroupSchema` in `src/types/budget.ts`
- [x] 1.5 Add `indicatorSchema` with values and history in `src/types/indicators.ts`
- [x] 1.6 Add `debtProjectionSchema` in `src/types/debt.ts`
- [x] 1.7 Re-export the new contracts from `src/types/index.ts`
- [x] 1.8 Add colocated contract specs proving valid payloads parse, twelve-slot arrays reject wrong lengths, non-finite values reject, and positional creditors reject

## 2. Month selection and managerial expenses

- [x] 2.1 Add `src/core/domain/month-selection.ts` with `selectMonthRange(activeMonths, start, end)` matching `ACTIVE_MONTHS.slice(min, max + 1)`
- [x] 2.2 Add `src/core/domain/expenses.ts` with `isFinancingCashMovement`, `isManagerialExpenseCategory`, and `filterManagerialExpenseGroups`
- [x] 2.3 Add `aggregateExpenses`, `selectedMonthValues`, group/category totals, ranking, and concentration helpers
- [x] 2.4 Add colocated specs for reversed ranges, active-month clamping, financing-movement exclusion, and retained interest/fee expenses

## 3. Revenue, comparison, and budget

- [x] 3.1 Add `src/core/domain/revenue.ts` with revenue total, target, target presence, and channel aggregation
- [x] 3.2 Add revenue×expense comparison rows with growth, ratio, and operational efficiency
- [x] 3.3 Add `src/core/domain/budget.ts` with monthly actual/budget series, execution, accumulated and latest deviation
- [x] 3.4 Add date-injected budget projection using elapsed days, days-in-month, and closed-month history
- [x] 3.5 Add colocated specs for null targets, zero-revenue ratios, execution/deviation, pace projection, and closed-month fallback

## 4. Delinquency and pricing

- [x] 4.1 Add `src/core/domain/delinquency.ts` with monthly series (`hasData`, nullable deposited/returned/rate) and creditor aggregation
- [x] 4.2 Add recurring-creditor detection for three or more months with returns
- [x] 4.3 Add `src/core/domain/pricing.ts` with the fixed labor set, other-category map, inclusion predicate, and period totals/averages
- [x] 4.4 Add colocated specs for empty months, recurring creditors, allowlist exclusion, and `Despesas com Pessoal` exclusion from "other"

## 5. Debt, indicators, and health

- [x] 5.1 Add `src/core/domain/debt.ts` with `buildManagerialMonthlySeries` producing all twelve rows and the legacy field set
- [x] 5.2 Add debt-service composition and pressure/coverage calculations with null revenue handling
- [x] 5.3 Add `src/core/domain/indicators.ts` with `normalizeIndicatorHistory`, monthly points, `pctChange`, `distanceToTarget`, `indicatorSnapshot`, `managerialTrend`, and `solvencyPercentage`
- [x] 5.4 Add `src/core/domain/health.ts` with indicator status, delinquency risk, debt health, weak-month detection, new-debt eligibility, and named thresholds
- [x] 5.5 Add colocated specs for debt-service exclusion of other financial expenses, indicator status boundaries, solvency normalization, risk thresholds, and weak-month blocking

## 6. Public surface and parity fixtures

- [x] 6.1 Add `src/core/domain/index.ts` explicit barrel and re-export it from `src/core/index.ts`
- [x] 6.2 Add `tests/golden/domain.synthetic.json` with representative inputs and expected outputs for calculations and health rules
- [x] 6.3 Add a parity spec that loads the synthetic golden with `loadSyntheticGolden` and compares with `expectDeepClose`
- [x] 6.4 Add a formatter parity spec covering `formatCurrency`, `formatCurrencyDetailed`, `formatPercent`, `formatNumber`, and `compactCurrency` with normalized whitespace
- [x] 6.5 Confirm no spec relies on `tests/golden/private/` and no real data is referenced
- [x] 6.6 Record the `domain` Node-builtin lint disambiguation in the design

## 7. Verification and review

- [x] 7.1 Run `pnpm typecheck` with zero errors
- [x] 7.2 Run `pnpm lint` with zero warnings and confirm the core boundary rules pass
- [x] 7.3 Run `pnpm test` and confirm all domain, contract, and parity specs pass
- [x] 7.4 Run `pnpm build` and confirm the static export succeeds
- [x] 7.5 Run `/opsx-review` and attach `review-quality.md` and `review-security.md`
