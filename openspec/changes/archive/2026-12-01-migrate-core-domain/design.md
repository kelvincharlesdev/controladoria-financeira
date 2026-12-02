## Context

The legacy dashboard computes all financial metrics inside DOM-oriented `render*()` functions that read the global `appData` and `ACTIVE_MONTHS`. The math is untested and duplicated across screens. Change 3 (import) and change 4 (shell/persistence) plus the five page changes all need this math, so it must become a tested, pure layer first.

Constraints:

- `src/core/` is pure TypeScript: no React, Next, Node APIs, browser globals, JSX, or dynamic imports. ESLint enforces this.
- `src/types/` is the leaf contract layer: Zod schemas and `z.infer` types, importing only other `src/types` modules.
- `src/core/` may import `src/types` and `src/core/format`; UI may import only `src/core/format` directly, never `core/domain`.
- Year is fixed to 2026; month-indexed arrays have twelve slots.
- Parity tolerance is `1e-6`; formatters already exist and must not be re-implemented.
- Real captures stay in ignored `tests/golden/private/`; committed fixtures are synthetic.

## Goals / Non-Goals

**Goals:**

- Add Zod contracts for the domain entities the calculations consume.
- Add a pure `src/core/domain` layer that reproduces the legacy calculations, thresholds, and null/zero semantics.
- Preserve the audited expense and debt-service rules exactly.
- Prove parity with synthetic golden fixtures and colocated Vitest specs.
- Expose a stable domain barrel for changes 3, 4, 6–12 to consume.

**Non-Goals:**

- Workbook parsing, fuzzy sheet matching, and `ACTIVE_MONTHS` recalculation (change 3).
- `AppData` envelope, provider/reducer, seed, localStorage, and v11→v12 migration (change 4).
- Any React component, page, chart, or DOM code.
- New product behavior, thresholds, categories, or formatters.
- UI-side display decisions such as home indicator status colors (page changes).

## Decisions

### 1. Contract layout: entity files plus a barrel in `src/types`

Add `revenue.ts`, `delinquency.ts`, `expenses.ts`, `budget.ts`, `indicators.ts`, and `debt.ts`, and re-export them from `src/types/index.ts`. A shared `monthlyArraySchema` (`z.array(z.number().finite()).length(12)`) and `monthNameSchema` (from `MONTHS`) prevent drift.

Rationale: the contracts are consumed by both domain and, later, persistence. Keeping them in the leaf layer respects the boundary policy and lets change 4 compose the `AppData` envelope without redefining entities.

Alternatives considered: a single `domain.ts` (harder to navigate once change 4 adds the envelope); hand-written interfaces (loses runtime validation that change 4 needs).

Entity shapes mirror the legacy payload:

- Revenue: `{ months, channels: [{ channel, months: [{ month, revenue, target }] }], totals: [{ month, revenue, target }], hasTargets? }`.
- Delinquency: `{ month, creditors: [{ name, deposited, returned }] }` (objects, not the v11 positional arrays).
- Expense group: `{ dre, category, actual }`.
- Budget group: `{ dre, category, actual, budget, annualBudget?, share? }`.
- Indicator: `{ id, name, min, max, formula, values, history: [{ date, value }] }`.
- Debt projection: `{ institutions, months: [{ month: "YYYY-MM", values, total }] }`; `values` length follows the institution count, so it is not fixed at twelve.

Zod objects default to stripping unknown keys; that is intentional for forward compatibility of stored payloads. Change 4 performs the actual restore validation and fallback.

### 2. Domain layout: one folder, entity modules, explicit barrel

Use `src/core/domain/` with `month-selection.ts`, `expenses.ts`, `revenue.ts`, `budget.ts`, `delinquency.ts`, `pricing.ts`, `debt.ts`, `indicators.ts`, and `health.ts`, exported by `src/core/domain/index.ts` and re-exported from `src/core/index.ts`.

Rationale: the legacy behavior groups naturally by screen/entity; matching that grouping keeps parity review tractable. Importing `sum`, `average`, `safeDivide`, `normalizeText`, and `toNumber` from `core/format` avoids new math helpers and respects `AGENTS.md`. The folder name `domain` collides with Node's `domain` builtin in the core lint group, so `eslint.config.mjs` removes it from the wildcard list and re-adds the exact bare `domain` path; `node:domain` remains caught by `node:*` and the core boundary is unchanged.

Alternatives considered: one large `domain.ts` (poor reviewability); a subfolder per module (overkill before change 4 attaches consumers).

### 3. Pure functions take data as arguments; no global state, DOM, or clock

Every function accepts the data it needs (`groups`, `revenue`, `activeMonths`, `range`, `today`, `cutoff`, etc.) and returns plain values. In particular:

- `selectMonthRange(activeMonths, start, end)` reproduces `ACTIVE_MONTHS.slice(min, max + 1)`. Its `start`/`end` stay as active-list indices for UI selection, while calculations resolve each selected month name back to its 12-slot calendar index via `MONTHS`, matching the legacy `ACTIVE_MONTHS` prefix invariant and remaining correct for filtered lists.
- Budget projection accepts `{ today, baseCutoffDate, indicators }` or precomputed `{ elapsedDays, daysInMonth }`; it never calls `new Date()` for "now".
- Indicator fallback uses `new Date(2026, index + 1, 0)` (month end), which is deterministic and matches `indicatorHistory`.

Rationale: the core lint forbids host globals; deterministic inputs make golden tests reproducible. The shell (change 4) supplies the real clock and `ACTIVE_MONTHS`.

### 4. Preserve legacy null/zero semantics explicitly

- Revenue missing → 0; revenue target missing → null.
- Delinquency month without records or positive deposited → deposited/returned/rate null.
- `safeDivide` returns 0 for a zero denominator; ratio-style fields that the legacy guards with `> 0` remain null instead of 0.
- `value || 0` fallback semantics from `sum`/`toNumber` are reused; do not add `?.` chains that change falsy handling.
- Two legacy quirks are preserved intentionally: revenue growth is null when the current month has no revenue (the `hasRevenue` guard), and budget `execution`/`latestDeviation`/`projectedExecution` keep the legacy `safeDivide` and `latestBudget || 1` formulas even when the budget is zero. Neither introduces a new null-semantics rule.

Rationale: pages and charts distinguish null (no data) from zero; collapsing them would change parity and empty states.

### 5. Preserve the audited expense and debt rules verbatim

- `isFinancingCashMovement` matches `emprestimos bancarios rotativo`, `pagamento de emprestimos`, and `estorno de antecipacao de titulos` via `normalizeText`.
- Managerial expense aggregation filters those out.
- Debt service = revolving debt + loan principal + `Juros sobre Empréstimos` only.
- Tariffs, IOF, generic interest, and fines remain expenses and are excluded from debt service.
- Pricing uses the fixed `PRICE_LABOR_CATEGORIES` set and `PRICE_OTHER_CATEGORIES` map, excluding `Despesas com Pessoal` from "other".

Rationale: these are audited v13/v32 rules and the most likely parity regressions.

### 6. Health thresholds as named constants

Define `DELINQUENCY_GOOD_RATE = 0.03`, `DELINQUENCY_CRITICAL_RATE = 0.05`, `DEBT_MAX_PRESSURE = 0.05`, `DEBT_MIN_COVERAGE = 1.2`, and `DEBT_WEAK_COVERAGE = 1` in `health.ts`. Indicator status keeps the legacy 12% gap and 25% excess constants local to the function.

Rationale: the thresholds appear in legacy text and calculations; naming them prevents silent drift while keeping the formulas recognizable.

### 7. Parity harness: synthetic golden plus direct scenario tests

Commit `tests/golden/domain.synthetic.json` (and small siblings if a module grows large) containing representative inputs and expected outputs for calculations and health rules. Load with `loadSyntheticGolden` and compare with `expectDeepClose`. Add direct Vitest cases for the spec scenarios (month selection, null semantics, thresholds) so failures point at a rule, not a blob. Do not require private golden files; they remain optional for future real-data spot checks.

Formatters are already ported. Verify them with a focused Intl test for `formatCurrency`, `formatCurrencyDetailed`, `formatPercent`, `formatNumber`, and `compactCurrency` using values already exercised by the legacy; normalize non-breaking spaces before comparing strings.

Rationale: the foundation established a unit-only harness; synthetic fixtures keep CI green without leaking real data.

### 8. Budget actual source

The Orçamento page reconstructs actual from `expenseGroups` whose `dre` matches the budget group `category` (the legacy `groupActualForRange(group.category, ...)` call),, clipped budget at `Math.max(0, budget)` as in `effectiveBudgetForGroup`. The `budgetGroups.actual` field stays in the contract because the legacy Home budget chart reads it; that reconciliation belongs to change 7.

Rationale: the two legacy paths differ; preserving each without inventing a merged rule avoids a parity surprise.

## Risks / Trade-offs

- [Floating-point drift from reordered operations] → Keep the legacy operation order and compare with `1e-6`; prefer folding with `sum`.
- [Date/timezone differences in indicator grouping] → Use deterministic month-end fallback and keep fixture dates mid-month; document that the shell reproduces the legacy local-date behavior.
- [Intl/ICU differences in formatter assertions] → Pin Node 22 and normalize non-breaking spaces; assert a small, stable set.
- [Ambiguity between `expenseGroups` and `budgetGroups.actual`] → Implement both legacy paths and defer the Home decision to change 7.
- [Scope creep into parsing or persistence] → Contracts exclude storage keys/envelope; parsers and `AppData` are explicitly later changes.
- [Over-strict Zod schemas rejecting legitimate legacy payloads] → Use finite numbers, nullable targets/values, and strip unknown keys; keep persistence fallback in change 4.

## Migration Plan

1. Add the domain entity schemas and update `src/types/index.ts`.
2. Add `src/core/domain` modules with functions and colocated `*.spec.ts`.
3. Re-export the domain barrel from `src/core/index.ts`.
4. Add synthetic golden fixtures and wire the formatter parity test.
5. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.
6. Run `/opsx-review` and attach `review-quality.md` and `review-security.md`.

Rollback: delete the new `src/types` and `src/core/domain` files and revert the barrel edits; nothing consumes the domain yet, so no runtime state is affected.

## Open Questions

- Should contracts eventually move to `z.strictObject` once restore validation lands? Deferred to change 4.
- Will the Home budget chart keep reading `budgetGroups.actual`, or switch to the reconstructed managerial actual? Deferred to change 7.
