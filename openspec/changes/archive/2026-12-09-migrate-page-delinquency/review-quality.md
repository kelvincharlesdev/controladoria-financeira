# Review Quality — migrate-page-delinquency

- Change: `migrate-page-delinquency`
- Date: 2026-12-09
- Checks: `pnpm typecheck` PASS; `pnpm lint` PASS; `pnpm test` PASS (315 passed, 1 skipped); `pnpm build` PASS
- Verdict: PASS

---

# Frontend Review — `migrate-page-delinquency`

**Verdict: PASS**

**BLOCKER status: none.** **HIGH status: none.** The change may be archived from a frontend-quality standpoint; only the manual parity checklist (tasks 6.5) and `/opsx-review` sign-off (6.6) remain pending.

## Summary
The change cleanly replaces the Inadimplência placeholder with a container/blocks composition, routes all derivation through `state → hook`, and keeps UI imports to `core/format` plus `ChartCanvas`. Reported post-review fixes are present and correct: recurring rows are single semantic buttons with `aria-pressed`, the detail pane uses `aria-live="polite"`, concentration legend and bars share `DELINQUENCY_RISK_COLORS`, horizontal charts default to a hidden legend, domain thresholds reuse the shared health constants, and the state exposes `rateLevel`. Chart tooltip formatting (`formatPercent(value/100)` / `formatCurrencyDetailed`) also matches Início's `*100` rate convention, so the `ChartCanvas` extension does not regress the existing charts. Remaining items are LOW/MEDIUM polish and maintainability concerns, not parity or architecture blockers.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| MEDIUM | `src/containers/delinquency-page/delinquency-page.tsx:24` | The full view is recomputed on every render, including unrelated dialog-selection state, with no memoization; on real sheets this rebuilds records, aggregates, sorts and recurring rows each time a row is selected. | `useDelinquencyView({ start, end, creditor, risk })` runs unconditionally each render; `setSelectedName` (`:106`) re-renders the container. `buildDelinquencyRecurringRows` does a nested `records.find` per month per creditor (`src/core/domain/delinquency.ts:294`), i.e. O(recurring × months × records). | Wrap the view in `useMemo` keyed on `data`, `activeMonths`, and the four filters (or move `dialogOpen`/`selectedName` render scope so selection doesn't rebuild the view); index records by month+name to avoid the nested scan. |
| LOW | `src/blocks/delinquency-kpis/delinquency-kpis.spec.tsx:49` | The "yellow-tone boundary" test doesn't actually pin the boundary: it asserts only `recurring: 2` (green) and `recurring: 4` (yellow), leaving `recurring: 3` unverified against legacy. | `delinquency-kpis.tsx:77` uses `data.recurring > 3 ? "yellow" : "green"`; the spec cases at `:49-50` skip exactly 3, so `>2`, `>3`, or `>=3` would all still pass. | Add explicit assertions for `recurring: 3` (green) and confirm `> 3` matches the legacy card class. |
| LOW | `src/blocks/delinquency-kpis/delinquency-kpis.tsx:111` | Button-vs-article is chosen by matching the display label string, coupling behavior to UI copy. | `if (card.action && card.label === "Credores reincidentes")`. | Key the branch on `card.action` alone, or add an explicit `kind` field to `DelinquencyKpiCard`. |
| LOW | `src/blocks/delinquency-kpis/delinquency-kpis.tsx:113` | The recurring KPI trigger doesn't advertise that it opens a modal. | Button has `aria-label` but no `aria-haspopup="dialog"`. | Add `aria-haspopup="dialog"` to the actionable recurring card button. |
| LOW | `src/containers/delinquency-page/delinquency-page.tsx:43` | Focus return assumes the trigger is still mounted; if data changes while the dialog is open and the recurring count drops to zero, the KPI reverts to a non-focusable `<article>` and focus return silently no-ops. | `recurringTriggerRef.current?.focus()` in `closeRecurring`; the ref is only attached in the actionable branch (`:115`). Not reachable through the normal modal overlay, only via external data replacement. | Keep a focusable fallback (e.g., page heading) or keep the trigger mounted with a disabled/empty state. |
| LOW | `src/blocks/delinquency-filters/delinquency-filters.tsx:49` | The "creditor no longer in options → all" fallback is duplicated between the block and the state selector. | Check present here and again at `src/state/app-data/delinquency.ts:107-110`. | Pass the resolved `view.start/end/creditor` and rely solely on the state fallback; drop the block-level re-derivation. |

## Parity notes

**Verified against the change spec/design (all PASS):**
- Month/creditor options and defaults derive from delinquency data; selects list only present months and sorted creditor names; risk buckets `Todas`/`Até 3%`/`Acima de 3% até 5%`/`Acima de 5%` map to`all/good/warning/critical` (`delinquency-filters.tsx:23-28`, `state/.../delinquency.ts:98-110`).
- Reversed range is calculated ascending while the selects keep the chosen values (`maintenance` slice via `selectMonthRange`, spec pinned by `delinquency.spec.ts:151`).
- KPI formulas/notes, zero-safe divisions, and `formatCurrency`/`formatPercent` usage match the spec; risk filter affects only the recurring count, not deposited/returned/rate.
- Trend branches (no comparison / `>15%` critical / `>0` warning / `≤0` good) and the exact pt-BR pill wording match (`delinquency-trend.tsx:23-29`).
- All four insights, ordering, levels from the shared `3%`/`5%` constants, and the null/empty behavior match (`delinquency.ts:189-246`, `delinquency-insights.tsx`).
- Concentration top-seven by returned with risk colors shared with the legend; ranking top-twelve by rate then returned with the spanning empty row (`delinquency.ts:130-148`, `chart-models.ts:12-16`).
- Recurring summary/rows (share, trend over returned months, interpretation) and dialog strings match; rows are single buttons with `aria-pressed`, detail pane is `aria-live="polite"`, Escape/backdrop/close and Tab trap are implemented (`delinquency-recurring-dialog.tsx:149-190,260-317`).
- Chart models: monthly dual-axis (`#2878bd` bars, `#3559a8` line, null→0 rate coercion, null returned gaps) and horizontal risk-colored concentration with `showLegend:false`/`indexAxis:"y"`; `ChartCanvas` keeps the vertical path and Início convention intact.
- Architecture/boundaries: no `core/domain`, `core/import`, `localStorage`, or `dangerouslySetInnerHTML` in containers/blocks (only a spec file under `blocks` imports domain, which boundaries ignores); provider remains the single writer.
- `AppShell` routes `cheques` → `DelinquencyPage` and preserves all other tabs; shell/page specs confirm the placeholder no longer appears for `cheques`.

**Limitations / manual checks still pending (not code findings):**
- Legacy source `legacy/*.html` is not present in this checkout (gitignored), so the exact legacy card tone threshold (finding row above), and a few copy/pluralization edge cases, could not be diffed directly.
- Manual side-by-side still required for: filter defaults/options, risk/creditor filtering, seed KPIs + trend, both charts, insights, ranking, recurring dialog keyboard/Escape/backdrop/focus return, and import refresh (tasks 6.5).
- The acknowledged legacy `ACTIVE_MONTHS.slice(first,last+1)` quirk means delinquency months outside the active set can be excluded/reordered; this is spec-sanctioned and should be spot-checked with real sheets, plus the "N meses analisados" note wording in the zero-delinquency fallback.
