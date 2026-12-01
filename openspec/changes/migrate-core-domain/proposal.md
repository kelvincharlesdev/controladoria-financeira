## Why

The legacy dashboard keeps its financial math inside DOM rendering functions, so the same rules are re-implemented per screen and none are covered by tests. Five upcoming changes (import, shell, and four pages) need that math. Porting the pure calculations once, now, gives them a single tested source of truth before any UI is built.

## What Changes

- Add Zod-backed domain contracts in `src/types` for the data the pure calculations consume: month-indexed revenue totals and channels, delinquency months and creditors, expense groups, budget groups, indicators (values plus history), and debt projection. The `AppData` envelope, persistence, and seed stay out (change 4).
- Add `src/core/domain` pure modules and a barrel for:
  - Month range selection over a supplied active-month list.
  - Revenue totals, targets, channel aggregation, and revenue×expense comparison rows.
  - Managerial expense filtering, monthly/group/category aggregation, ranking, and concentration.
  - Budget execution, deviation, and date-injected projection.
  - Delinquency monthly series, creditor aggregation, recurring-creditor detection, and risk classification.
  - Pricing allowlists and period totals/averages for labor and other expense groups.
  - Debt managerial monthly series (revenue, expenses, investments, debt-service parts, pressure, coverage).
- Add indicator status, history normalization, monthly points, trend, and snapshot calculations, including solvency percentage normalization.
- Add health rules: indicator target status, delinquency risk thresholds, debt health (pressure ≤ 5% and coverage ≥ 1.20x), weak-month (< 1.00x) detection, and new-debt eligibility.
- Preserve the audited expense rules: `isFinancingCashMovement` excludes Rotativo, loan principal, and anticipation reversal; debt service is only Rotativo + principal/amortization + `Juros sobre Empréstimos`.
- Prove parity with synthetic golden fixtures and Vitest within `1e-6`, and verify the existing formatters against the legacy `Intl` output.
- Explicit non-goals: no workbook parsing or `ACTIVE_MONTHS` recalculation (change 3), no provider/reducer/seed/persistence or app shell (change 4), no pages or UI, and no new product behavior.

## Capabilities

### New Capabilities
- `domain-data-contracts`: Zod schemas and inferred types for month-indexed revenue, delinquency, expense, budget, indicator, and debt-projection entities.
- `domain-calculations`: pure month selection, revenue, expense, budget, delinquency, pricing, and debt-service calculations.
- `domain-health-rules`: indicator target status and trends, delinquency risk thresholds, and debt health/new-debt criteria.

### Modified Capabilities

## Impact

- New contracts: `src/types/` domain entity files plus an index barrel update.
- New domain code: `src/core/domain/` modules with colocated `*.spec.ts`; `src/core/index.ts` re-exports the domain surface.
- New tests and fixtures: `tests/golden/*.synthetic.json` and helper usage; no private data required.
- Unchanged: `src/app`, UI layers, parsers, persistence, dependencies, and build configuration.
- Privacy: synthetic fixtures only; real captures remain in ignored `tests/golden/private/`.
