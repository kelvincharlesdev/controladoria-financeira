# AGENTS.md

## What this repo is

Migration of the Kimika pt-BR financial dashboard from a single HTML file to a
Next.js 16.4.6 app. The legacy dashboard is kept locally at
`legacy/Controladoria_Financeira_2026 (3).html` and is the parity reference. It is
gitignored because it embeds real financial data; never commit it.
The new app has seven screens only: Início, Inadimplência, Faturamento×Despesas,
Orçamento×Realizado, Indicadores, Endividamento, and Precificação.

Stack: React 19.3, TypeScript 6.0.3, Tailwind CSS 4.3.5, Chart.js 4.4.7,
SheetJS 0.20.3 (official tarball), Zod 4.6.7, Vitest 5.1.2, pnpm 10.22.
Year 2026 is fixed. The app is local/single-user, with no login, backend, database,
or API, and deploys as a static export.

Migration plan: `openspec/roadmap.md` (13 changes, created just in time).
Workflow: OpenSpec changes in `openspec/changes/`; each change ends with
`/opsx-review`.

## Run and verify

- Install: `pnpm install`.
- Dev: `pnpm dev` (http://localhost:3000).
- Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
- Full gate: `pnpm verify` (typecheck + lint + test + build).
- Build output: `out/` (static export). Do not open it with `file://`; serve it.
- Legacy reference: `cmd.exe //c start "" "legacy/Controladoria_Financeira_2026 (3).html"`
  (quoted path; the legacy file needs internet for its CDNs).
- Debt fixture derivation: `pnpm derive:6h` (reads `planilhas/` and writes ignored
  files to `tests/fixtures/private/`).
- Do not add npm scripts that are not in `package.json`.

## Architecture

- `src/app/` is the thin Next.js route layer. One route `/` hosts the seven tabs.
- `src/containers/` compose screens and own page-level state; `src/blocks/`
  compose sections; `src/components/` are reusable presentational units.
- `src/types/` is the leaf contract layer: Zod schemas and `type = z.infer`
  types. It must not import app, UI, or core code.
- `src/core/` is pure TypeScript: domain rules, import, persistence, empty
  initial data, format. It must not import React, Next, or browser APIs. `src/core/format` is
  the only core slice UI may import directly.
- `src/state/` owns the provider and reducer; `src/hooks/` exposes read/select
  helpers. One writer (`AppDataProvider`) persists data; components never write
  `localStorage` directly.
- `tests/` holds fixtures, golden JSON, and helpers. Unit specs are colocated
  next to the code as `*.spec.ts` / `*.spec.tsx`.
- `eslint-plugin-boundaries` enforces the layer rules. Do not weaken the policy
  to make an import pass; move the code or expose it through the correct layer.
- New pages require a nav entry, a container, a render path, and a place in the
  provider; keep the legacy tab order and labels.

## Data and persistence

- Planned `AppData` keys (change 4+): `revenue`, `delinquency`, `expenseGroups`,
  `budgetGroups`, `indicators`, `dataQuality`, optional `debtProjection`.
- Delinquency creditors are `{ name, deposited, returned }`, not positional arrays.
- Month-indexed arrays have 12 slots (`MONTHS`, Jan–Dec). `YEAR` is 2026.
- Persistence envelope: `{ savedAt, sourceImportedAt, data }` under
  `controladoria-financeira-2026-v12`. Migrate v11
  (`controladoria-financeira-2026-v11`) by mapping `cheques`→`delinquency` and
  `faturamento`→`revenue`.
- Initial state and restore fallback are `EMPTY_APP_DATA` from
  `src/core/empty-data` (no synthetic demo data at runtime). The empty
  placeholder is never persisted.
- "Newer wins" compares `sourceImportedAt ?? savedAt` only across non-empty
  v12/v11 candidates; ties prefer v12. Empty saved candidates are ignored.
- Validate restored data with Zod. Invalid or unreadable payloads fall back to
  the empty initial data; never trust a shape just because it is in
  `localStorage`.
- `ACTIVE_MONTHS` is recalculated after import: a month is analyzable only when
  it has actual expense or revenue movements. Budget, targets, indicators, and
  delinquency data do not unlock a month.
- Never reintroduce a runtime synthetic seed; `tests/fixtures/synthetic-data.ts`
  is test-only. The empty shell shows a pt-BR onboarding state with an import
  action and hides the base summary. "Baixar HTML revisado" is out of scope for
  the new app and must not be reintroduced.

## Spreadsheet import contract

Import is all-or-nothing: parse everything, validate, then apply; on failure
apply nothing. Sheet names are fuzzy-matched by `findSheet()` (accent, case, and
punctuation insensitive). `findSheet()` composes `normalizeText` with punctuation
stripping; `normalizeText` itself preserves punctuation for display:

- `GERAL 2026` or `% de Inadimpencias`: month header row, then
  `Credor | Depositado | Devolvido`. Real blocks include `MEDIA` rows and 210
  creditor rows per block; May can arrive as the serial `46143`.
- `Faturamento por Canal de Venda`: two monthly blocks (`Faturamento 2026`, then
  `Metas Faturamento 2026`), columns `Mês ... Total`; channels are dynamic.
  Falls back to the legacy layout when the new one is absent.
- `Soma por categoria`: official actuals; `Grupos` + `Categorias` + months. The
  sheet `Total` row is ignored and totals are reconstructed from category rows.
- `Orçamentos`: category in column A, month columns, annual budget in column N.
  The `TOTAL` group is ignored.
- `Indicadores`: date row plus indicator rows matched by name (liquidez
  corrente/seca/imediata/geral, grau de solvência).
- `Gestão de Endividamento`: Santander must be in column B; read N institutions
  from B up to the column whose header contains "total". Real sheets are 5+G;
  the legacy capture is 6+H. Reject when `|total − sum| > 1`.

## Business rules to preserve

- `isFinancingCashMovement()` excludes `Empréstimos Bancários Rotativo`,
  `Pagamento de Empréstimos`, and `Estorno de Antecipação de Títulos` from
  managerial expenses.
- Debt service = Rotativo + principal/amortization + `Juros sobre Empréstimos`
  only (see `managerialMonthlySeries()`, v32 comment). Tariffs, IOF, generic
  interest, and fines are expenses, not debt service.
- Health thresholds: debt pressure ≤ 5% of revenue and debt coverage ≥ 1.20x.
  Indicator target ranges live in the `definitions` array inside the legacy
  `parseExpenseWorkbook`.
- Pricing only includes categories explicitly allowlisted in
  `PRICE_LABOR_CATEGORIES` / `PRICE_OTHER_CATEGORIES` (and excludes
  `Despesas com Pessoal` from "other"). New spreadsheet categories do not enter
  pricing until added there.
- Preserve legacy labels, warnings, empty states, and exact Intl formatting:
  `formatCurrency` (0 decimals), `formatCurrencyDetailed` (2),
  `formatPercent` (1), `formatNumber` (2), `compactCurrency` (1 compact).
  Keep the `value || 0` fallback semantics.
- Golden parity is unit-only: compare new calculations against captured JSON with
  tolerance `1e-6`. Manual side-by-side checks are required for UI parity.

## Editing conventions

- Code, tests, comments, and commit messages in English; UI text and domain data
  in pt-BR.
- Files and folders in `kebab-case`; components in `PascalCase`; one folder per
  cohesive module/component.
- Use the `@/` alias. Use explicit barrels. Do not add a new formatting helper
  when an existing one in `src/core/format` fits.
- Prefer server components; add `"use client"` only where interaction or browser
  APIs require it. Never access `window`/`document` during render.
- React escapes text by default. If `dangerouslySetInnerHTML` is unavoidable,
  run spreadsheet/user text through `escapeHtml`.
- Do not reformat untouched files. Prettier is the formatter; run it on files you
  edit only.
- Pin dependencies exactly. Use the official SheetJS 0.20.3 tarball; never fall
  back to vulnerable `xlsx@0.18.5`.
- Do not add Playwright, Cypress, or axe. Verification is Vitest plus the manual
  page checklist.
- Real workbooks (`planilhas/`), private fixtures, and private golden captures
  must never be committed or copied into `public/` or `out/`. No synthetic demo
  payload may be reachable from runtime source or the static bundle.

## Review gate

- Every change ends with `/opsx-review`, which runs `pnpm typecheck`, `pnpm lint`,
  `pnpm test`, and `pnpm build`, then delegates `frontend-reviewer` and
  `security-reviewer`.
- Reports are written to `openspec/changes/<change>/review-quality.md` and
  `review-security.md`.
- Archive is blocked while either report is missing, has `Verdict: FAIL`, or has a
  `BLOCKER`/`HIGH` finding. Deterministic checks are authoritative.
- Reviewers are read-only; fix findings in the implementation, then rerun the
  gate.

## Legacy reference

The old single-file dashboard remains the source of truth for behavior. Do not
edit `legacy/`. The file is local-only and ignored; never commit it or copy it into
`public/` or `out/`. Its DOM-driven `render*()` functions, `DEMO_DATA`, localStorage
v11 format, and CDN-based Chart.js/SheetJS are reference material only; the new
app must not copy its global mutable state or direct DOM manipulation.
