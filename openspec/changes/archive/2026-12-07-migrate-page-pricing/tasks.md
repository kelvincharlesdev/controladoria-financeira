## 1. Domain pricing helpers

- [x] 1.1 Add `PRICE_SCENARIOS`, `PricingScenario`, and `pricingScenarios(average)` to `src/core/domain/pricing.ts`, marking the 6.000 volume as highlighted.
- [x] 1.2 Add `PricingCompositionCategory`, `PricingCompositionGroup`, and `pricingComposition(groups, range)` reusing the existing allowlists and `pricingPeriodTotal`.
- [x] 1.3 Implement composition order (`Despesas com Pessoal` first, then `PRICE_OTHER_CATEGORIES` order), zero-category/zero-group filtering, and pt-BR alphabetical sorting.
- [x] 1.4 Extend `src/core/domain/pricing.spec.ts` for scenarios (fixed volumes, highlight, zero average) and composition (order, filtering, sorting, empty result).

## 2. State selector and hook

- [x] 2.1 Add `src/state/app-data/pricing.ts` with `PricingView` and `buildPricingView(groups, start, end)` that normalizes the range, calls `pricingForRange`, `pricingScenarios`, and `pricingComposition`.
- [x] 2.2 Add `src/state/app-data/pricing.spec.ts` covering reversed-range normalization, month count, totals/averages, and composition wiring.
- [x] 2.3 Add `src/hooks/pricing.ts` exporting `usePricingView(start, end)` that reads `useAppData()` and returns the selector result; export it from the hooks barrel if consistent.

## 3. Presentational blocks

- [x] 3.1 Add `src/blocks/pricing-period/` with labeled "Mês inicial"/"Mês final" selects over `MONTHS`, the "Meses no período" tile, and change callbacks.
- [x] 3.2 Add `src/blocks/pricing-rateio/` with title, subtitle, note, "Total no período"/"Média mensal" tiles, and the scenario table (formatted volumes and two-decimal BRL costs, highlighted 6.000 row).
- [x] 3.3 Add `src/blocks/pricing-composition/` (`"use client"`) with group toggle buttons (`aria-expanded`, `aria-controls`), category rows, and the pt-BR empty state.
- [x] 3.4 Add a pure `toggleExpanded(expanded, key)` helper for the composition block.
- [x] 3.5 Add `renderToStaticMarkup` specs for the period, rateio, and composition blocks plus a spec for `toggleExpanded`.

## 4. Container and shell wiring

- [x] 4.1 Add `src/containers/pricing-page/` (`"use client"`) owning `start`/`end` state (defaults 3/8), calling `usePricingView`, and composing the heading, period, two rateio panels, and composition panel.
- [x] 4.2 Add a `PricingPage` render spec inside `AppProvider` asserting the legacy heading/panels, formatted values, and absence of placeholder text.
- [x] 4.3 Update `src/containers/app-shell/app-shell.tsx` to render `PricingPage` for the `precificacao` tab and keep `PlaceholderPage` for the other tabs.
- [x] 4.4 Confirm existing shell specs still pass and adjust only if the placeholder assertion is affected.

## 5. Verification

- [x] 5.1 Run `pnpm typecheck` and fix any type errors.
- [x] 5.2 Run `pnpm lint` and resolve any boundary or a11y findings.
- [x] 5.3 Run `pnpm test` and confirm all pricing/shell specs pass.
- [x] 5.4 Run `pnpm build` and confirm the static export succeeds.
- [x] 5.5 Perform the manual parity checklist: default April–September, period changes, 6.000 highlight, keyboard toggles, empty state, and two-decimal currency.
- [x] 5.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
