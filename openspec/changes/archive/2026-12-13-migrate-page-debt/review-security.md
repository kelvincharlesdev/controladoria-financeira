# Review — Security

- **Change:** `migrate-page-debt`
- **Date:** 2026-12-13
- **Checks:** typecheck PASS · lint PASS · test PASS (114 files / 507 tests, 1 skipped) · build PASS (static export)
- **Reviewer verdict:** PASS

> Remediation applied after the review: none of the LOW findings were exploitable through the supported import flow. The debt threshold constants now reuse the domain values, and the projection render path gained an explicit absent-projection spec. No security-relevant behavior changed.

# Security Review — `migrate-page-debt`

**Verdict: PASS**

**Summary**
This change is a read-only analytical screen (`DebtPage`) over data already held by `AppDataProvider`; it adds no new parser, persistence, network, or server behavior. Spreadsheet-derived text (institution names) reaches the DOM only through React text nodes and Chart.js canvas labels, which are not HTML, and there is no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, direct `localStorage`, or console logging anywhere in the added/changed surface. `buildDebtView` handles an absent/empty `debtProjection` by returning `null` and rendering an empty-state note, uses guarded division/`Number.isFinite` checks for pressure/coverage, and guards array indexing behind a `months.length` check. Dependencies are unchanged (Chart.js `4.4.7`, official SheetJS `0.20.3` tarball; no `xlsx@0.18.5`), and the app remains a static export with no API routes; no private fixtures or goldens are copied into the bundle. No BLOCKER or HIGH issues were found; remaining items are hardening.

**Findings**

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| LOW | `src/state/app-data/debt.ts:154`, `src/state/app-data/debt.ts:221` | Peak is computed with `Math.max(...array)`, which spreads the whole array into a call. Real projections are tiny, but a pathological imported/persisted `months` array could approach engine argument-count limits and throw `RangeError`, crashing the debt tab. No data exposure; self-DoS only. | `const peak = Math.max(...totals);` and `peak: formatCurrency(Math.max(...values))` over arrays built from `debtProjection.months`; the envelope is capped at 10 MB (`src/core/persistence/envelope.ts:5`) and the workbook at 100,000 rows/sheet (`src/core/import/orchestrate.ts:25`), so a crafted input could in principle reach this. | Replace both spreads with a `reduce`/loop max (or cap the projection month count) to make the computation independent of argument-count limits. |
| LOW | `src/state/app-data/debt.ts:225-232` | The detail table copies `item.values` verbatim while the header is driven by `institutions`. The schema does not enforce equal lengths (only the parser does), so a crafted persisted payload with mismatched lengths renders a misaligned detail table (no crash/XSS). The same schema (`src/types/debt.ts:6`) accepts any `\d{2}` month, including out-of-range `00`/`99`, which `projectionMonthLabel` silently rolls over. | `detail.rows = months.map((item) => ({ ... values: item.values.map(...) }))` with `institutions` passed separately; `debtMonthSchema` uses `/^\d{4}-\d{2}$/` without a 01–12 range check. The importer always builds equal-length `values` (`src/core/import/debt.ts:110`) and valid months, so this is not reachable via the supported import workflow. | Normalize `values` to `institutions.length` (pad/truncate) in `buildProjection`, and add `z.string().regex(/^\d{4}-(0[1-9]\|1[0-2])$/)` (or equivalent) to `debtMonthSchema` as defense-in-depth. |
| LOW | `pnpm-lock.yaml:2240-2241` | Pre-existing (not introduced by this change): the SheetJS tarball is version-pinned but not integrity-pinned, so installs trust whatever bytes the CDN returns. | `resolution: {tarball: https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz}` has no `integrity:` field (registry entries do). | Record the SHA-512 integrity in the lockfile or vendor a checksummed copy; out of scope for this change. |

**Privacy check**
- **Ignored paths:** static inspection of `.gitignore` confirms `out/` (`:7`), `planilhas/` (`:21`), `tests/fixtures/private/*` except `.gitkeep` (`:22-23`), `tests/golden/**/*.json` except `*.synthetic.json` and `tests/golden/private/*` (`:24-27`), `/legacy/` (`:30-31`), and `*.xlsx`/`*.xls`/`*.xlsm`/`*.csv`/`*.ods` with synthetic-only un-ignores (`:33-42`). The only real workbooks findable are under `tests/fixtures/private/` (ignored), and the committed goldens are `*.synthetic.json`.
- **Bundle:** `next.config.ts:4` sets `output: "export"`; `src/app/` contains only `page.tsx`, `layout.tsx`, and `globals.css` (no API routes or server-only secrets). No `out/` or `public/` tree exists in the working copy to inspect, and the only render-time data is the synthetic `DEMO_DATA` seed (e.g. `src/core/seed/demo-data.ts:149-161` uses a synthetic institution and values). No `process.env`, tokens, credentials, or absolute user paths appear in `src/`.
- **Tests:** `debt.spec.ts`, `debt-page.spec.tsx`, `app-shell.spec.tsx`, and `chart-models.spec.ts` use synthetic placeholders and the seed only; no private fixture paths or real creditor/amount data are referenced.
- **Persistence:** reads are Zod-validated (`src/core/persistence/envelope.ts:37`, `src/core/persistence/migrate-v11.ts:119`) and invalid/old payloads fall back to the seed; quota/JSON errors are swallowed in `src/state/app-data/storage.ts:6-25`. No component writes `localStorage`; only `AppDataProvider` persists (`src/state/app-data/provider.tsx:31-35`).
- **Rendering safety:** project-wide grep found no `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function`; no `console.*` calls in the new blocks; the new charts stay client-only via `"use client"` and the lazy `import("chart.js/auto")` inside `useEffect` (`src/components/chart-canvas/chart-canvas.tsx:1,217`), so no Chart.js runs during static export.
- **Evidence limit:** I did not run `git`/`git check-ignore`; the ignore and bundle statements above are static (`.gitignore`, glob results, `next.config.ts`, `src/app/`), not runtime-verified.
