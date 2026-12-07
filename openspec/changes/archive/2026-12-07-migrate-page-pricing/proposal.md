## Why

The pure pricing domain (allowlists, period totals, and averages) already landed in
`migrate-core-domain`, but the Precificação tab still renders the generic
placeholder. Users cannot yet see the managerial cost-per-piece analysis that the
legacy dashboard provides, so one of the seven screens remains unavailable.

## What Changes

- Add the Precificação screen for the `precificacao` tab, replacing its placeholder
  with the legacy layout: analysis-period selector, "Rateio 1 — Mão de Obra" and
  "Demais Despesas" cards, cost-per-piece scenarios, and the collapsible
  "Composição dos Rateios" table.
- Own the period selection (start/end month) in a client container, defaulting to
  April–September like the legacy page, with a normalized range and a live month
  count.
- Reuse `pricingForRange` for totals and averages, and derive the scenario rows
  (5.000, 5.500, 5.800, 6.000, 6.800, 7.500 pieces/month) and composition groups
  (allowlisted groups and categories, zero-value filtering, alphabetical
  ordering) through pure, testable helpers.
- Preserve legacy pt-BR labels, empty states, the highlighted 6.000 row, and
  two-decimal currency formatting.
- Wire the screen into the app shell so only the `precificacao` tab renders it;
  the other tabs keep their current placeholders.
- Do not add data editing, new pricing categories, new dependencies, or any HTML
  export.

## Capabilities

### New Capabilities

- `pricing-page`: the Precificação screen — period selection, labor and other
  rateio totals/averages, cost-per-piece scenarios, composition breakdown, empty
  states, and accessible collapsible groups, derived from imported expenses.

### Modified Capabilities

<!-- None. The pricing calculations and app-shell tab contract are consumed unchanged. -->

## Impact

- New code: `src/containers/pricing-page/` (screen container and period state),
  pricing blocks/components for the rateio cards, scenario tables, and
  composition table, plus pure helpers for scenarios and composition, each with
  colocated `*.spec.ts(x)`.
- Modified: `src/containers/app-shell/app-shell.tsx` renders the pricing
  container for the `precificacao` tab instead of `PlaceholderPage`.
- May extend `src/core/domain/pricing.ts` (or a sibling pure module) with a
  composition/scenario derivation that reuses the existing allowlists.
- Unchanged: parsers, import pipeline, persistence envelope, seed, other screens,
  business thresholds, and dependencies. No new npm packages.
- Privacy: pricing renders only data already held by the provider; no workbook
  bytes or private fixtures are added or bundled.
