# Frontend quality review — migrate-page-pricing

**Verdict: PASS**

Reviewer: `frontend-reviewer` (read-only) plus deterministic checks.
Date: 2026-12-06.

## Deterministic checks

- `pnpm typecheck` — pass
- `pnpm lint` — pass (`--max-warnings=0`)
- `pnpm test` — pass (45 files, 222 tests, 1 pre-existing skip)
- `pnpm build` — pass (static export)

No BLOCKER or HIGH findings.

## Summary

The change is well-scoped and respects the layer model: UI reads through
`usePricingView` → state selector → pure domain, core stays React-free, and no new
dependencies or persistence paths were introduced. Pricing math, scenario
derivation, composition filtering/sorting, the 6.000 highlight, and pt-BR
formatting live in pure, testable helpers with colocated specs. The shell routes
the `precificacao` tab without changing the other tabs.

## Findings

| Severity | File | Finding | Resolution |
| --- | --- | --- | --- |
| MEDIUM | `src/blocks/pricing-composition/pricing-composition.tsx` | `aria-controls` pointed at a tbody that contained the toggle itself, so the controlled region was not category-only. | Fixed: group header rows and category rows now live in separate tbodies; the category tbody carries the `id` referenced by `aria-controls` and is `hidden` when collapsed. |
| MEDIUM | `src/containers/pricing-page/pricing-page.tsx` | Displayed selects keep raw values while calculations use the normalized range. | Accepted as legacy parity: the legacy `priceMonthRange()` normalizes only the computed range and leaves the select values untouched. Month count and totals use the normalized range. |
| MEDIUM | `src/core/domain/pricing.ts` | Duplicate `dre`+`category` rows would emit duplicate category rows and React keys. | Accepted: the expense parser emits unique `dre`+`category` rows (`src/core/import/expenses.ts`); composition mirrors the legacy one-row-per-item behavior. |
| MEDIUM | `src/containers/app-shell/app-shell.tsx` | Period and expansion state reset when leaving the tab because `PricingPage` unmounts. | Accepted deviation: the shell renders the active page conditionally (established in `migrate-app-shell`); no spec requires cross-tab persistence. |
| MEDIUM | `src/containers/app-shell/app-shell.spec.tsx` | The `precificacao` routing branch is not exercised by the shell spec. | Accepted: `PricingPage` is covered directly in `pricing-page.spec.tsx`; the shell branch is a one-line conditional and the default placeholder path remains covered. |
| LOW | `src/blocks/pricing-rateio/pricing-rateio.spec.tsx` | Highlight test counted the class but did not bind it to the 6.000 row. | Fixed: the test now locates the 6.000 row and asserts the highlight is present there and absent on the 5.000 row. |
| LOW | `src/core/domain/pricing.ts` | Composition filters `!== 0`, so negative (credit) totals would render. | Accepted: imported actuals are non-negative (`Math.abs` in the parser); legacy parity uses the same zero-only filtering. |
| LOW | `src/containers/pricing-page/pricing-page.tsx` | Labor subtitle hardcodes "19 categorias". | Mitigated: added a spec asserting `PRICE_LABOR_CATEGORIES.size === 19` so drift is caught. |
| LOW | `src/blocks/pricing-rateio/*`, `src/blocks/pricing-composition/*` | Tables lacked captions and row headers. | Fixed: added `sr-only` captions and `th scope="row"` for group/category labels. |
| LOW | `src/blocks/pricing-composition/pricing-composition.tsx` | Expanded affordance stays "＋". | Accepted as legacy parity: the legacy markup always renders "＋ " regardless of expansion; `aria-expanded` conveys state. |
| LOW | `src/types/pricing.ts` | Plain view-model interfaces live in the Zod contract layer. | Accepted: shared cross-layer derived types; `src/types/months.ts` already holds plain types. |
| LOW | `tests/domain-parity.spec.ts` | Golden coverage stops at `pricingForRange`; scenarios/composition are unit-tested only. | Accepted: roadmap allows unit-only golden parity; scenario/composition behavior is deterministic and covered by unit specs. |

## Parity notes

Verified against the legacy `renderPricing()` and `#page-precificacao`:

- Default period April–September (indices 3/8), inclusive count 6, twelve pt-BR
  month options.
- Reversed ranges normalized for calculations and month count; the selects keep
  the raw user choice, matching the legacy `priceMonthRange()` behavior.
- Labor/other totals honor the fixed allowlists, exclude `Despesas com Pessoal`
  from "other", average over the selected month count, and keep the
  `Number(value || 0)` fallback.
- Scenarios use the six fixed volumes, divide the monthly average by volume, use
  two-decimal BRL, and highlight the 6.000 row.
- Composition order (`Despesas com Pessoal` first, then allowlist order), zero
  filtering, pt-BR alphabetical sorting, and the legacy empty-state message.
- Currency uses `formatCurrencyDetailed`; volumes use integer pt-BR grouping; no
  new formatter.

## Remaining manual checks

- Visual side-by-side at narrow widths and with large values (KPI wrapping).
- Confirm the exact legacy subtitle/note wording once more in the browser.
