# Controladoria Financeira 2026

A local, single-user pt-BR financial dashboard for Kimika. The app reads a set of
spreadsheets, derives managerial indicators, and renders seven screens: Início,
Inadimplência, Faturamento×Despesas, Orçamento×Realizado, Indicadores,
Endividamento, and Precificação. Year 2026 is fixed.

This repository is the Next.js 16 migration of the legacy single-file dashboard. The
legacy file remains the parity reference and is kept locally only (it embeds real
financial data).

## Requirements

- Node.js >= 22.21.1
- pnpm 10.22

Dependencies are pinned exactly. SheetJS comes from the official `xlsx@0.20.3`
tarball; do not substitute `xlsx@0.18.5`.

## Install and run

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Scripts

| Command              | Purpose                                           |
| -------------------- | ------------------------------------------------- |
| `pnpm dev`           | Development server                                |
| `pnpm build`         | Static export into `out/`                         |
| `pnpm typecheck`     | Next type generation plus strict TypeScript       |
| `pnpm lint`          | ESLint, including layer boundaries and a11y rules |
| `pnpm test`          | Vitest unit and parity suites                     |
| `pnpm test:watch`    | Vitest in watch mode                              |
| `pnpm test:coverage` | Vitest with coverage                              |
| `pnpm format`        | Prettier write                                    |
| `pnpm format:check`  | Prettier check                                    |
| `pnpm verify`        | typecheck + lint + test + build                   |
| `pnpm derive:6h`     | Derive the legacy 6+H debt fixtures (local only)  |

The build output in `out/` is a static site. Do not open it with `file://`; serve it
with any static file server, for example `pnpm dlx serve out`.

## Architecture

- `src/app/` — thin Next.js route layer; one route hosts the seven tabs.
- `src/containers/` — compose screens and own page-level state.
- `src/blocks/` — compose page sections.
- `src/components/` — reusable presentational units.
- `src/types/` — leaf Zod contracts and inferred types.
- `src/core/` — pure domain, import, persistence, empty initial data, and formatting.
  No React, Next, or browser APIs.
- `src/state/` — the provider and reducer. `AppDataProvider` is the only writer.
- `src/hooks/` — read/select helpers and client-only UI hooks.
- `tests/` — fixtures, golden captures, and helpers.

`eslint-plugin-boundaries` enforces the allowed import directions. Keep domain logic
in `src/core`, expose it through `src/state` and `src/hooks`, and keep components
presentational.

## Data and privacy

- The active payload is stored under `controladoria-financeira-2026-v12`. The legacy
  v11 payload is migrated on restore.
- A fresh browser with no valid saved payload opens in an explicit pt-BR empty state
  with an import action; no synthetic demo rows or totals are shown or bundled.
- Synthetic data used by tests lives only in `tests/fixtures/synthetic-data.ts`.
- Real workbooks, private fixtures, private golden captures, and the legacy HTML are
  gitignored. Never commit them or copy them into `public/`, `out/`, screenshots, or
  documentation.
- Import runs entirely in memory. Workbook bytes are never sent over the network.
- Import is all-or-nothing: parse and validate everything, then apply; on failure the
  previous data is kept.
- The file picker accepts `.xlsx`/`.xls` only, rejects more than 10 files or any file
  above 50 MB before reading bytes, and the import engine enforces sheet, row, column,
  and cell caps during parsing without evaluating formulas or HTML.

Sheet matching is accent/case/punctuation insensitive. The import parsers cover the
delinquency, revenue, actual expense, budget, indicator, and debt sheets. The debt
sheet is read from column B up to the column whose header contains "total", so both
the legacy 6-institution layout and the current 5+G layout work.

## Hardening

- A fresh browser shows a pt-BR onboarding empty state with a primary
  "Importar planilhas" trigger; importing replaces it with the active screen and
  restores it on reload. The empty placeholder is never persisted.
- A page-level error boundary keeps the header, navigation, and populated base
  summary usable when a screen fails, with a pt-BR retry.
- Charts load through one shared, selectively registered Chart.js runtime, show a
  pt-BR message if the runtime fails, and disable animation under reduced motion.
- The import and recurring-creditor dialogs contain keyboard focus, close on Escape,
  lock background scrolling, and return focus to their trigger.
- A skip link, focusable main landmark, tab-change announcement, and shared
  `:focus-visible` style cover document navigation.
- A storage write failure shows a dismissible pt-BR warning without losing the
  in-memory data.

## Verification

Run the full gate before review:

```bash
pnpm verify
```

Automated checks cover calculations, golden parity, import behavior, state selectors,
and static-rendered UI. Complete the browser checklist in
[`docs/manual-parity.md`](docs/manual-parity.md) for visual parity, keyboard behavior,
reduced motion, and responsive layout. Every change ends with `/opsx-review`; see
`AGENTS.md` and `openspec/roadmap.md` for the workflow.
