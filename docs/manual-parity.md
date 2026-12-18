# Manual parity checklist

- **Change:** `empty-initial-state` (follow-up to `migrate-hardening`)
- **Review date:** 2026-12-17
- **Environment:** Node 22 / pnpm 10.22 / static export (`out/`) / empty initial state and synthetic test fixture
- **Evidence:** unit, golden, state, block, container, and static-render specs;
  headless Edge functional and layout checks over the static export; code inspection.
  Every checklist item has a recorded result and review date.

> Do not paste real creditor, channel, or institution names, workbook file names,
> amounts, screenshots of real data, or private fixture paths into this file or any
> commit. Use the synthetic test fixture and synthetic fixtures only.

## Screens

| Screen               | Checks                                                                                                   | Result           | Notes                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------- |
| Início               | KPI cards, period filter, four charts, indicator summary, navigation actions, empty states               | PASS (automated) | Covered by `home-page` and `home-*` specs; layout checked in headless Edge at 320/768/1280.                     |
| Inadimplência        | Filters, KPI cards, monthly evolution, concentration, ranking, recurring-creditor dialog, empty state    | PASS (automated) | Covered by `delinquency-page` and block specs; recurring dialog confirmed in headless Edge with synthetic data. |
| Faturamento×Despesas | Filters, executive KPIs, comparison table/chart, channels, expense trend/diagnostics, equilibrium        | PASS (automated) | Covered by `revenue-expenses-page` and block specs; layout checked in headless Edge at 320/768/1280.            |
| Orçamento×Realizado  | Filters, budget/actual KPIs, trend, projection, execution table, deviation insights, action plan         | PASS (automated) | Covered by `budget-page` and block specs; layout checked in headless Edge at 320/768/1280.                      |
| Indicadores          | Filters, KPI cards, trend, history table (caption/scope), target status, managerial insights             | PASS (automated) | Covered by `indicators-page` and block specs; layout checked in headless Edge at 320/768/1280.                  |
| Endividamento        | Analysis KPIs, health/target/new-debt cards, evolution table, method note, projection KPIs/charts/tables | PASS (automated) | 5+G and derived 6+H fixtures; layout checked in headless Edge at 320/768/1280.                                  |
| Precificação         | Period, rateio table, composition, cost-per-piece scenarios, allowlisted categories                      | PASS (automated) | Covered by `pricing-page` and block specs; layout checked in headless Edge at 320/768/1280.                     |

## Import and persistence

| Check                                                            | Result           | Notes                                                                                                                                                                     |
| ---------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import trigger opens the dialog in the header                    | PASS             | `AppShell`/`ImportPanel` specs.                                                                                                                                           |
| Multiple `.xlsx`/`.xls` files are listed before processing       | PASS             | `ImportDialog` spec.                                                                                                                                                      |
| All-or-nothing apply keeps previous data on any failure          | PASS (automated) | Import orchestration and panel specs.                                                                                                                                     |
| Warnings do not block a successful import                        | PASS (automated) | Import orchestration specs.                                                                                                                                               |
| Success toast and base summary update                            | PASS             | Static-render and panel specs; success status and summary confirmed in headless Edge.                                                                                     |
| v12 restore, v11 migration, invalid payload falls back to empty  | PASS (automated) | `app-persistence`, restore, and store specs; empty placeholder is never persisted.                                                                                        |
| Fresh browser opens the empty onboarding state with no demo rows | PASS             | Confirmed in clean headless Edge profile: "Nenhuma base importada", no seed strings, empty localStorage.                                                                  |
| Onboarding primary trigger opens, cancels, and imports workbooks | PASS             | Confirmed in headless Edge: dialog labelled/described, Cancelar kept empty state and returned focus to the trigger, synthetic workbook import revealed the active screen. |
| Onboarding success feedback survives the panel swap              | PASS             | Confirmed in headless Edge: shell-owned status region showed the synthetic success message after the onboarding panel unmounted, then dismissed on timeout.               |
| Focus moves to main content after onboarding success             | PASS             | Confirmed in headless Edge: active element after import was the focused main landmark; populated header imports returned focus to the header trigger.                     |
| Reload restores imported base instead of the empty state         | PASS             | Confirmed in headless Edge: v12 envelope persisted and screen/summary restored after reload.                                                                              |
| Storage write failure shows a dismissible warning, keeps data    | PASS             | Triggered by a simulated quota failure in headless Edge; warning shown and dismissed.                                                                                     |

## Keyboard and focus

| Check                                                               | Result | Notes                                                                                 |
| ------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------- |
| Skip link is the first focusable element and targets `main-content` | PASS   | `AppShell` spec.                                                                      |
| Tab changes announce the active screen without stealing focus       | PASS   | Confirmed in headless Edge: live-region text updated and focus stayed on the tab.     |
| Import dialog traps Tab/Shift+Tab and closes on Escape              | PASS   | Confirmed in headless Edge: Tab wraps forward/back, Escape closes.                    |
| Recurring-creditor dialog uses the same focus containment           | PASS   | Confirmed in headless Edge with synthetic recurring data: Tab wraps, Escape closes.   |
| Closing a dialog returns focus to its trigger                       | PASS   | Confirmed in headless Edge after closing the import dialog.                           |
| Background scrolling is locked while a dialog is open               | PASS   | Confirmed in headless Edge: `body` overflow locked and restored.                      |
| Focus-visible rings cover navigation, filters, and actions          | PASS   | Confirmed in headless Edge: light ring on dark surfaces, dark ring on light surfaces. |

## Reduced motion and performance

| Check                                                         | Result | Notes                                                                                                              |
| ------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------ |
| Charts use the shared selectively registered Chart.js runtime | PASS   | `chart-runtime` spec asserts the component list.                                                                   |
| Chart failure shows a pt-BR status instead of a blank canvas  | PASS   | Confirmed in headless Edge by failing the chart chunk: three fallback messages replaced the canvases.              |
| `prefers-reduced-motion: reduce` disables chart animation     | PASS   | Confirmed in headless Edge with media emulation: frames did not change under reduce; animated normally without it. |
| Chart.js and SheetJS stay out of the initial route chunk      | PASS   | Dynamic loaders plus ESLint engine import guards.                                                                  |
| Static export succeeds with no server runtime                 | PASS   | `pnpm build` during verification.                                                                                  |

## Responsive layout

| Check                                                          | Result | Notes                                                                                           |
| -------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| Navigation stacks on small screens and sits left on `md+`      | PASS   | Headless Edge layout checks passed at 320/768/1280 px.                                          |
| Tables scroll horizontally instead of overflowing the viewport | PASS   | All seven tabs checked in headless Edge: wrappers fit, no overflow.                             |
| Dialogs fit small viewports and remain scrollable              | PASS   | Import dialog fits at 320/768/1280; recurring dialog uses the same max-height/overflow classes. |
| Charts resize with their container                             | PASS   | All canvases fit at 320/768/1280 after grid `min-width: 0` fix.                                 |

## Sign-off

| Item                             | Result           | Date       |
| -------------------------------- | ---------------- | ---------- |
| Automated gate (`pnpm verify`)   | PASS             | 2026-12-17 |
| Headless browser functional pass | PASS (Edge, CDP) | 2026-12-17 |
| Review gate (`/opsx-review`)     | PASS             | 2026-12-17 |
