# Migration roadmap

Target: Next.js 16.4.6 + TypeScript 6.0.3 + Tailwind CSS 4.3.5, static export,
single local user, no backend or database. The legacy single-file dashboard is
kept locally at `legacy/Controladoria_Financeira_2026 (3).html` (gitignored because it embeds real data).

## Rules

- One change at a time, in the order below.
- Create each change just in time; do not pre-create future changes.
- Every change must preserve the legacy behavior unless the spec says otherwise.
- Every change ends with `/opsx-review`; archive is blocked while a report has a
  `BLOCKER` or `HIGH` finding.
- Real workbooks and real golden captures stay out of git.

## Changes

| #   | Change                         | Depends on            | Done when                                                                                                 |
| --- | ------------------------------ | --------------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | `migrate-foundation`           | —                     | Repository, toolchain, legacy reference, golden harness, review gate, and roadmap are in place.            |
| 2   | `migrate-core-domain`          | 1                     | Pure domain calculations, health rules, month selection, and formatters match legacy golden values.        |
| 3   | `migrate-core-import`          | 2                     | All five parsers, validation, all-or-nothing import, and `ACTIVE_MONTHS` recalculation pass golden tests. |
| 4   | `migrate-app-shell`            | 1, 2                  | App shell, navigation, provider/reducer, seed, and v11→v12 persistence work with the seven tab targets.   |
| 5   | `migrate-import-panel`         | 3, 4                  | Import UI reads the workbooks, shows errors/warnings, and applies data only on success.                    |
| 6   | `migrate-page-pricing`         | 2, 4                  | Precificação renders and matches legacy values for the allowlisted categories.                            |
| 7   | `migrate-page-home`            | 2, 4                  | Início renders summary cards, charts, and alerts with legacy parity.                                       |
| 8   | `migrate-page-delinquency`     | 2, 4                  | Inadimplência renders totals, rates, creditor drilldown, and month filters with legacy parity.             |
| 9   | `migrate-page-revenue-expenses`| 2, 4                  | Faturamento×Despesas renders both series, margins, and charts with legacy parity.                          |
| 10  | `migrate-page-budget`          | 2, 4                  | Orçamento×Realizado renders execution, projection, and category breakdown with legacy parity.              |
| 11  | `migrate-page-indicators`      | 2, 4                  | Indicadores renders history, targets, and status with legacy parity.                                      |
| 12  | `migrate-page-debt`            | 2, 3, 4               | Endividamento reads 5+G and 6+H layouts and renders projection, pressure, and coverage with parity.        |
| 13  | `migrate-hardening`            | 1–12                  | Accessibility, performance, error states, documentation, and final parity checklist are complete.          |

## Notes

- Change 5 lands before the pages so later page changes consume a real import path.
- The debt parser is generalized in change 3 and consumed in change 12; the
  legacy capture uses the derived 6+H fixtures from `scripts/derive-6h.mjs`.
- `ACTIVE_MONTHS` is recalculated only from actual expense or revenue movements.
- The seven screens are the only screens in v1: Início, Inadimplência,
  Faturamento×Despesas, Orçamento×Realizado, Indicadores, Endividamento,
  Precificação.
