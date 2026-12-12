# Frontend Quality Review

- **Change**: migrate-page-budget
- **Date**: 2026-12-12
- **Checks**: typecheck PASS · lint PASS · test PASS (88 files, 425 passed / 1 skipped) · build PASS
- **Verdict**: PASS

# Frontend Review — `migrate-page-budget`

**Verdict: PASS**

## Summary

The change implements the Orçamento×Realizado screen with the legacy structure, labels, thresholds, and project derivation. The four prior findings were addressed correctly: the zero-budget latest-month KPI no longer fabricates a percent, situation classification moved out of the table block into `buildBudgetView`, the dead projection guard is gone, and the added tests cover the projection `over` branch, top-4 cap, and all four table situations. Layer boundaries, single-writer persistence, server/client split, and accessibility are sound. Remaining items are LOW-severity polish/edge-case notes; the only documented gap is the intentional manual visual parity (task 6.5).

## Findings

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| LOW | `src/blocks/budget-table/budget-table.tsx:94,136` | Expansion state is keyed by row *index* (`budget-group-${index}`), so when a filter/import reorders the deviation-sorted rows, a previously expanded index now opens a different group. Legacy rebuilds the table and resets expansion on each render. | Rows are sorted by deviation in `src/state/app-data/budget.ts:194-195`; `useState<Set<string>>` keyed by index at `budget-table.tsx:50`. | Key expansion by a stable group identity (e.g., `row.category`) so a reorder doesn't remap the open row, or clear `expanded` when the rows change. |
| LOW | `src/state/app-data/budget.ts:671-678` | Guidance suffix uses a first-match ternary (`vendas` > `financeiras` > `administrativas`), whereas legacy appends *every* matching suffix in sequence. Diverges only if a Grupo Omie name contains multiple keyword stems. | Legacy applies cumulative `if (n.includes(...))` at lines 9412-9414; current data groups contain at most one stem, so seed behavior is unaffected. | If exact parity matters for future names, apply all matching suffixes in the same order, or document the single-suffix assumption. |
| LOW | `src/blocks/budget-kpis/budget-kpis.tsx:19` | The new `yellow` tone maps to `#ffff8d`, a very pale accent on white for the "Último mês sem orçamento comparável" card; it is nearly invisible as a 4px top border and inconsistent with the stronger warning yellow (`#eab308`) used in the projection block. | `ACCENTS.yellow` at line 19; projection uses `#eab308` at `budget-projection.tsx:234`. | Use a more legible warning accent (e.g., `#eab308`) for consistency and visibility. |
| LOW | `src/core/domain/budget.ts:264-265,554` | Derived fields `BudgetCategoryContribution.latest/previous` and `BudgetProjectionView.emptyGroups` are computed and tested but never consumed by the UI (table uses `category.total`, projection checks `data.groups.length`). | `budget-projection.tsx:271` checks `data.groups.length`, not `emptyGroups`; `src/state/app-data/budget.ts:207-210` drops `latest/previous`. | Either consume them or drop them from the view to reduce surface; not blocking. |

## Parity notes

Checks that passed against the legacy reference:

- **Accumulation KPIs**: labels (`Orçamento acumulado`/`Orçamento do mês`, month count, `Realizado acumulado`, `Desvio acumulado`, `Estouro/Folga do último mês`), formulas, and accent/status tones match `renderBudget()` (legacy 9315-9318). The new zero-budget latest-month branch is an intentional, tested improvement over the legacy `safeDivide(..., latestBudget || 1)` escape.
- **Projection**: single-month/current-open-month/`budget > 0` visibility, `projectBudget` pace/history fallback, basis text, daily curves + cutoff pin, insight branches/wording, KPI notes, and per-group risk threshold (`projectedGap/budget > 0.15`) match legacy 9196-9294. Deterministic cutoff from `baseCutoffDate` vs legacy `new Date()` is the documented divergence.
- **Deviation insights**: order and wording (`Acumulado…`, `Maior pressão`, `latest-over`, `Financeiro em base comparável`) and thresholds (`0.08`, `1.25`) match legacy 9389-9396.
- **Action plan**: top-4 by deviation, `recurring` at `monthsOver >= ceil(months/2)`, `1.25` critical cut, guidance/suffix strings, and no-overrun state match legacy 9403-9415.
- **Table**: sort by deviation, `Sem orçamento` (`budget === 0 && actual > 0`), `Crítico > 1.08`, `Atenção > 1`, `Controlado` else, `—` execution for unbudgeted, and category composition rows match legacy 9423-9428.
- **Formatting**: `formatCurrency` (0), `formatCurrencyDetailed` (2), `formatPercent` (1), `value || 0`/`safeDivide` semantics preserved.
- **Architecture/data flow**: blocks import only `@/core/format`; derivation lives in `state`/`core/domain`; container is the single client owner of filters; no `localStorage`/`document` in the page; only `budget-table` is `"use client"` beyond the container.
- **Accessibility**: `h1`→`h2` order, labeled `<label>`-wrapped selects, table `<caption>`/`scope`/`aria-expanded`/`aria-controls`, chart `role="img"` + sr-only figcaption.

Still pending (documented, not a code defect): task 6.5 manual side-by-side visual parity — filter defaults/options, projection visible/hidden, both charts, status pills, drilldown, single-month selection, and post-import refresh. Re-run the manual checklist with a real import to confirm projection visibility against the real `baseCutoffDate` and chart/table visuals.
