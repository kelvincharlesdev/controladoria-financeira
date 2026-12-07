## Context

Change 6 of the migration roadmap, depending on the pure pricing domain (change 2)
and the shell/provider (change 4). Today `src/core/domain/pricing.ts` already
implements the fixed allowlists and `pricingForRange` (period totals and
averages), with unit specs. The `precificacao` tab, however, still renders
`PlaceholderPage`.

The legacy page (`renderPricing()` and `#page-precificacao`) adds UI behavior that
the domain does not yet model: an analysis-period selector defaulting to April–
September, a month count, six fixed cost-per-piece scenarios, and a collapsible
composition table built from the same allowlists. The legacy layout, labels,
notes, empty state, and two-decimal currency formatting are the parity target.

Constraints:

- Layer policy: `src/core` is pure; only `src/core/format` may be imported by
  UI. `src/state` may import core; `src/hooks` may import state; containers,
  blocks, and components may not import `src/core/domain` directly. Domain
  results therefore must be bridged through state and exposed to UI via a hook.
- `AppDataProvider` is the single writer; pricing is read-only and must refresh
  from `expenseGroups` after an import.
- The app is a static export with a single client-rendered shell; the pricing
  screen owns local period state, which is client-only.
- Tests are Vitest in a Node environment (no jsdom, no Testing Library);
  presentational output is checked with `renderToStaticMarkup`, so derivations
  and toggle state must live in pure, testable helpers.
- No real workbooks or private fixtures are involved; pricing only renders data
  already in the provider.

## Goals / Non-Goals

**Goals:**

- Replace the `precificacao` placeholder with the legacy pricing screen.
- Preserve period selection defaults, normalization, month count, totals,
  averages, scenarios, composition order/filtering/sorting, empty state, labels,
  and two-decimal BRL formatting.
- Reuse the existing allowlists and `pricingForRange` instead of duplicating
  rules.
- Keep the layer policy intact by bridging domain derivations through state.
- Make the composition groups keyboard-operable with `aria-expanded`.

**Non-Goals:**

- Changing pricing allowlists, calculations, thresholds, or parsers.
- Editing expense data, adding/removing categories, or per-user configuration.
- Charts, exports ("Baixar HTML revisado"), new dependencies, or visual redesign
  beyond the legacy layout.
- Other screens and the shell's tab contract.

## Decisions

### 1. Extend `src/core/domain/pricing.ts` with scenario and composition helpers

Add pure exports next to the existing allowlists:

```ts
export const PRICE_SCENARIOS = [5000, 5500, 5800, 6000, 6800, 7500] as const;

export interface PricingScenario {
  pieces: number;
  costPerPiece: number;
  highlighted: boolean;
}

export function pricingScenarios(average: number): PricingScenario[];

export interface PricingCompositionCategory { name: string; total: number }
export interface PricingCompositionGroup {
  key: string;
  name: string;
  total: number;
  categories: PricingCompositionCategory[];
}

export function pricingComposition(
  groups: readonly ExpenseGroup[],
  range: MonthRange,
): PricingCompositionGroup[];
```

`pricingScenarios` divides the average by each fixed volume and marks index 3
(6.000) as highlighted. `pricingComposition` reuses `laborPricingItems`,
`otherPricingItems`, `PRICE_OTHER_CATEGORIES`, and `pricingPeriodTotal`; it emits
`Despesas com Pessoal` first, then the other groups in allowlist order, drops
zero-value categories, sorts categories with `localeCompare(..., "pt-BR")`, and
drops groups whose total is zero — matching `renderPricing()`.

Rationale: the derivation is domain logic and belongs with the allowlists so it
is unit-testable without React and stays the single source of truth. Alternatives:
derive in the container (not unit-testable under the Node test setup and would
duplicate allowlist knowledge); inline in JSX (untestable).

### 2. Bridge domain results through a state selector and a hook

Add `src/state/app-data/pricing.ts` exporting a pure selector:

```ts
export interface PricingView {
  start: number;
  end: number;
  count: number;
  laborTotal: number;
  laborAverage: number;
  otherTotal: number;
  otherAverage: number;
  laborScenarios: PricingScenario[];
  otherScenarios: PricingScenario[];
  composition: PricingCompositionGroup[];
}

export function buildPricingView(
  groups: readonly ExpenseGroup[],
  start: number,
  end: number,
): PricingView;
```

It normalizes the range with `selectMonthRange(MONTHS, start, end)`, calls
`pricingForRange`, then `pricingScenarios` and `pricingComposition`.

Add `src/hooks/pricing.ts` exporting `usePricingView(start, end)` that reads
`useAppData()` and returns `buildPricingView(data.expenseGroups, start, end)`.
The hook imports the selector by deep path (like `app-data.ts` imports the
context) to avoid widening the state barrel.

Rationale: `state` may import `core/domain`, `hooks` may import `state`, and
containers may import `hooks`; this is the sanctioned path and keeps UI free of
direct core-domain imports. Alternatives: import `pricingForRange` in the
container (boundary violation); put derivation in `hooks` (hooks may not import
core/domain).

### 3. Container owns period state; blocks are presentational

Add `src/containers/pricing-page/pricing-page.tsx` (`"use client"`) owning
`start`/`end` state initialized to `3`/`8` (Abril–Setembro). It calls
`usePricingView(start, end)` and renders the heading, the period block, the two
rateio blocks, and the composition block, passing values and change handlers as
props. Presentational blocks:

- `src/blocks/pricing-period/` — two labeled selects over `MONTHS`, the
  "Meses no período" tile, and change callbacks.
- `src/blocks/pricing-rateio/` — title, subtitle, note, "Total no período" and
  "Média mensal" tiles, and the scenario table for one rateio.
- `src/blocks/pricing-composition/` — `"use client"` table of group toggles and
  category rows; owns the expanded-set state.

Rationale: page-level period state belongs in the container; blocks stay
focused and render props. Alternatives: one monolithic container (harder to test
and reuse); domain state in the provider (period is ephemeral view state, not
persisted data).

### 4. Composition toggles use a button with `aria-expanded`

Instead of the legacy clickable `<tr>`, each group row contains a `<button>` with
the group name, `aria-expanded`, and `aria-controls` pointing at a row group.
Expanded state is a `Set<string>` keyed by group key, toggled through a pure
`toggleExpanded(expanded, key)` helper so it can be unit-tested. Category rows
render only when expanded (or with `hidden`), preserving the legacy collapsed
default. This is an intentional accessibility improvement over the legacy DOM
handler while keeping the same visible labels and behavior.

Rationale: `<tr>` click handlers are not keyboard-operable and fail a11y review;
a real button satisfies the spec and the review gate. Alternatives: keep the
`<tr>` handler (a11y failure); use native `<details>` (table layout breaks).

### 5. Formatting uses existing helpers

Money values use `formatCurrencyDetailed` (two-decimal pt-BR BRL, matching the
legacy `priceCurrency`). Scenario volumes use `pieces.toLocaleString("pt-BR")`
for integer grouping (`5.000 peças/mês`); no existing formatter fits integer
grouping, and a component-local `toLocaleString` avoids adding a redundant
`core/format` helper. All numeric reads keep the legacy `Number(value || 0)`
fallback semantics through `pricingPeriodTotal`.

Rationale: exact Intl parity with the legacy output and no new formatting API.
Alternatives: add `formatInteger` to `core/format` (unnecessary surface now;
can be promoted later if another screen needs it).

### 6. App shell routes the pricing tab to the container

`AppShell` renders `<PricingPage />` when `activeKey === "precificacao"` and keeps
`PlaceholderPage` for every other tab. The shell stays the owner of the active
tab; the pricing container owns only the period.

Rationale: minimal change to the shell, no URL or tab-contract changes.
Alternatives: register a page map in `tabs.ts` (premature for one page; can be
generalized as more screens land).

### 7. Testing strategy

- Core: extend `pricing.spec.ts` for scenarios (including the highlighted index
  and zero average) and composition (group order, zero filtering, pt-BR sorting,
  empty result).
- State: `buildPricingView` spec for range normalization, count, totals, and
  composition wiring over a small fixture.
- Presentational: `renderToStaticMarkup` specs for the period block, rateio
  block (labels, formatted totals, scenario rows, 6.000 highlight), and
  composition block (group/category rendering and empty state); pure
  `toggleExpanded` spec.
- Container/shell: a `PricingPage` render inside `AppProvider` asserting the
  legacy heading/panels and no placeholder text; keep the existing shell specs.
- Manual checklist: select changes, toggle keyboard operation, and side-by-side
  layout parity (no jsdom runner).

Rationale: matches the existing test tooling and the roadmap's unit-only golden
rule. Alternatives: add jsdom/Testing Library (explicitly out of scope).

## Risks / Trade-offs

- [Boundary violation from importing `core/domain` in UI] → All domain access
  goes through `src/state` + `src/hooks`; the existing boundaries lint enforces it.
- [Composition diverges from legacy ordering] → Emit groups in the exact
  `Despesas com Pessoal` + `PRICE_OTHER_CATEGORIES` order and sort categories with
  `localeCompare("pt-BR")`; specs cover order and sorting.
- [Duplicate category rows if a workbook has repeated `dre`/`category`] → Same as
  legacy (one row per group item); the parser emits unique category rows, and a
  spec documents the current behavior.
- [Period state defaults drift from legacy] → Initialize to indices 3/8 and test
  the default count of 6; normalization is covered by a reversed-range scenario.
- [Interaction/a11y not exercised by Node tests] → Pure toggle helper specs plus
  a manual keyboard/visual checklist in the review.
- [Hydration changes seed values after mount] → Pricing is read-only and derives
  from the provider; the shell already tolerates post-hydration replacement.
- [Large numbers overflow KPI tiles] → Use the legacy responsive card layout with
  wrapping values; verify manually at narrow widths.

## Migration Plan

1. Add `pricingScenarios`, `pricingComposition`, and `PRICE_SCENARIOS` with
   core specs.
2. Add `buildPricingView` state selector with a spec.
3. Add the `usePricingView` hook.
4. Add the pricing period, rateio, and composition blocks with static-render and
   pure-helper specs.
5. Add the `PricingPage` container and route the `precificacao` tab in
   `AppShell`; update/add shell-page specs.
6. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then
   `/opsx-review`.
7. Rollback: remove the `AppShell` branch and the new pricing files; domain
   helpers are additive and no persisted shape changes.

## Open Questions

- None blocking. Exact Tailwind spacing can be tuned during implementation
  against the legacy layout without changing spec-level behavior.
