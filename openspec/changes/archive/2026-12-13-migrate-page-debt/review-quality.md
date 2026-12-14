# Review — Quality

- **Change:** `migrate-page-debt`
- **Date:** 2026-12-13
- **Checks:** typecheck PASS · lint PASS · test PASS (114 files / 507 tests, 1 skipped) · build PASS (static export)
- **Reviewer verdict:** PASS

> Remediation applied after the review: the two MEDIUM findings (domain threshold reuse and the absent-projection render spec) and the LOW findings for the unchecked 3.1–3.3 tasks, the missing placeholder-negative assertion, and the explicit `endividamento` branch were addressed. Deterministic checks were rerun and remain green.

# Frontend Review — `migrate-page-debt`

Verdict: PASS

## Summary

The change cleanly replaces the Endividamento placeholder with a composed `DebtPage`, bridges the existing domain debt/health helpers through a sanctioned state selector and hook, and adds only additive `ChartCanvas` options. Layer boundaries are respected (no `@/core/domain` imports in blocks/containers, state→hook→container flow intact), reference month is deterministic from `baseCutoffDate`, and the unit/render specs cover the KPI/health/target/new-debt/table and projection surfaces. Remaining issues are maintainability/test-completeness items (duplicated thresholds, an unverified empty-projection render, dead placeholder code), not blocking defects.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| MEDIUM | `src/state/app-data/debt.ts:99-102` | Threshold constants are re-declared instead of reused from the domain, so the row tone thresholds and the consolidated health thresholds can drift. | `HEALTHY_PRESSURE/WARNING_PRESSURE/HEALTHY_COVERAGE/WEAK_COVERAGE` duplicate `DEBT_MAX_PRESSURE`/`DEBT_WARNING_PRESSURE`/`DEBT_MIN_COVERAGE`/`DEBT_WEAK_COVERAGE` in `src/core/domain/health.ts:8-11`; state is allowed to import `core/domain`. | Import the domain constants and reuse them in `pressureTone`/`coverageTone` and the KPI tone logic. |
| MEDIUM | `src/containers/debt-page/debt-page.spec.tsx:9-48` | No render spec exercises the absent/empty projection branch required by the "Projection absent data keeps the page stable" requirement; the empty-state note is only covered at the state level. | `debt-page.spec.tsx` renders only the seed (which has `debtProjection`); `debt.spec.ts:347-352` asserts `projection === null` but no markup test asserts the empty note renders and KPI/chart/table blocks do not. | Add a `DebtPage` render test with no `debtProjection` (or a `DebtProjectionKpis` empty variant) asserting the "Projeção de parcelas indisponível…" note and absence of projection tables/charts. |
| LOW | `src/state/app-data/debt.ts:138-143` | Locale-dependent month label is computed during render, so static prerender (Node) and browser hydration could format differently. | `toLocaleDateString("pt-BR", { month: "short", year: "2-digit" })` runs inside `buildDebtView` at build-time prerender and again on hydration; only Node output is asserted (`debt.spec.ts:288-290`). | Verify in a real browser; if separators/spacing differ, replace with a deterministic month-label formatter. |
| LOW | `src/components/placeholder-page/placeholder-page.tsx:1-25` | The placeholder component is now dead code after the AppShell placeholder branch was removed. | No consumers remain (only the component's own files reference `PlaceholderPage`); `AppTab.title`/`description` and `findAppTab` in `src/containers/app-shell/tabs.ts:10-15,68-70` are now consumed only by their own spec. | Remove `PlaceholderPage` and prune the now-unused tab metadata/`findAppTab`, or document why they are retained. |
| LOW | `openspec/changes/migrate-page-debt/tasks.md:20-22` | Tasks 3.1–3.3 remain unchecked though implemented. | `src/blocks/debt-projection-charts/chart-models.ts` and `chart-models.spec.ts` exist and pass, but the three subtasks are still `[ ]`. | Mark 3.1–3.3 complete; leave only 7.5/7.6 pending. |
| LOW | `src/containers/debt-page/debt-page.spec.tsx:9-27` | Task 6.2 asked the DebtPage spec to assert absence of placeholder text; it does not. | No `not.toContain("Análise em migração")` in `debt-page.spec.tsx`; only `app-shell.spec.tsx:50` covers it. | Add the negative placeholder assertion to the DebtPage spec. |
| LOW | `src/components/chart-canvas/chart-canvas.tsx:113-137` | The horizontal (`indexAxis === "y"`) currency tick path used by the institution bar chart is not directly covered. | `chart-canvas.spec.tsx:114-133` asserts currency ticks only for the `"x"` path; the `"y"` value-axis branch is shared code but unasserted. | Add a `buildOptions(..., "y", ...)` currency tick assertion. |
| LOW | `src/containers/app-shell/app-shell.tsx:56-58` | A terminal `else` renders `DebtPage`, so any future tab key added to `AppTabKey` without a branch would silently render the debt screen. | The chain matches six keys explicitly and falls through to `DebtPage`. | Match `activeKey === "endividamento"` explicitly and use an intentional fallback. |

## Parity notes

Checks that passed (code + tests):
- Layer policy: blocks/containers import no `@/core/domain`; `state/app-data/debt.ts` uses `@/core/domain`; `hooks/debt.ts` bridges via `useAppData`; `ChartCanvas` is client-only and lazy-imports Chart.js.
- Deterministic reference month: `referenceMonthIndex` derives from `baseCutoffDate` (missing/invalid → `12`), no wall-clock month; specs cover cutoff-month-partial, cutoff-after-movement, and missing cutoff.
- Consolidated KPIs: value/note/tone formulas and the `value || 0` / `safeDivide` semantics match the spec ("Sem base" / "—" on missing base).
- Health/verdict and new-debt eligibility: thresholds (≤5% / ≥1.20x; warning ≤10% / ≥1.00x), weak-month sentence, and eligibility gating mirror the spec.
- Monthly table: columns, `(parcial)` label, pressure/coverage threshold tones, footnote, `caption`/`scope` present; movement months listed in calendar order.
- Projection: five KPIs, dynamic institution count (no hardcoded limit), sorted institution chart series, annual/institution/detail tables, absence → `null`; charts carry matching `aria-label` and `summary`.
- ChartCanvas additions: `fill` defaults to `false`, `background` overrides `backgroundColor`, `currency` formats ticks/tooltips with zero decimals; existing specs remain green.
- AppShell: renders `DebtPage` for `endividamento`, other tabs unchanged, no placeholder text.

Manual checks still pending (cannot be closed from the diff):
- Exact-string parity for the method note, health/new-debt/target copy, period pill, projection subtitle, and closing criterion note.
- Exact accent hex colors against legacy (KPI/health/table tones).
- Visual chart parity (fill opacity, bar color/direction/order) and the 5-institution vs 6-institution fixture.
- Browser hydration of the `Intl` month labels (see LOW finding).
- Note: the legacy file under `legacy/` is access-restricted in this review environment, so exact legacy-string verification is based on the proposal/design/spec descriptions only, not a direct source read.
