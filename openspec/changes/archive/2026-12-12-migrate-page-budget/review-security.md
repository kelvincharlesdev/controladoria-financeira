# Security Review

- **Change**: migrate-page-budget
- **Date**: 2026-12-12
- **Checks**: typecheck PASS · lint PASS · test PASS (88 files, 425 passed / 1 skipped) · build PASS
- **Verdict**: PASS

# Security Review — `migrate-page-budget`

Verdict: PASS

## Summary

The three previously blocking fixture files no longer contain legacy-rendered totals, deviations, or category amounts: `budget-table.spec.tsx`, `budget-insights.spec.tsx`, and `budget-action-plan.spec.tsx` now use round synthetic numbers and generic `Categoria A/B/C` labels. The non-finite execution path is fixed in `budget-insights.tsx:39-40,58` and `budget-action-plan.tsx:48,58-60`, rendering "—" instead of "∞%". The change adds no parsing, persistence, network, or dependency surface; category/group text is rendered as escaped React children and charts render to `<canvas>`. No BLOCKER, HIGH, or MEDIUM findings remain; one pre-existing LOW is restated below.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| LOW | `src/blocks/budget-table/budget-table.tsx:110,140`; `src/blocks/budget-insights/budget-insights.tsx:57,62-68`; `src/blocks/budget-projection/budget-projection.tsx:278`; `src/blocks/budget-action-plan/budget-action-plan.tsx:57,87` | Spreadsheet-derived group/category names reach the DOM unmodified, so bidi/zero-width control characters in a crafted workbook could visually spoof labels (display integrity only; React still escapes HTML, so no XSS). | `normalizeText` (`src/core/format/text.ts:1-7`) only strips accents/case; `stripControlCharacters` (`src/core/import/orchestrate.ts:67-79`) is applied only to the workbook basename, not to `category`/`dre` values. | Optional hardening: strip bidi/zero-width control characters when values enter state or import. Pre-existing and out of scope, consistent with prior reviews. |

## Privacy check

- **Ignored paths:** `.gitignore:7` (`out/`), `:20-27` (`planilhas/`, `tests/fixtures/private/*` except `.gitkeep`, `tests/golden/**/*.json` except `*.synthetic.json`, `tests/golden/private/`), `:30-31` (`/legacy/`), and `:33-42` (`*.xlsx`/`*.xls`/`*.xlsm`/`*.csv`/`*.ods`, with synthetic-only unignores) cover real workbooks, private fixtures, and private golden captures.
- **Bundle exclusion:** no `public/` directory exists, `out/` is absent and gitignored, and no `src` file imports `tests/fixtures/private`, `tests/golden`, `planilhas/`, or `legacy/` (grep returned no matches). `src/app/` contains only `page.tsx`, `layout.tsx`, and `globals.css`, with no API routes.
- **Fixture contents:** the fixed specs use synthetic round values and generic `Categoria A/B/C` labels. Remaining seed-derived assertions (`src/state/app-data/budget.spec.ts:29-33`, `src/blocks/budget-kpis/budget-kpis.spec.tsx:6-31`, `src/containers/budget-page/budget-page.spec.tsx:29-30`) match the committed synthetic `DEMO_DATA` (`src/core/seed/demo-data.ts:46,60,64` — "Canal Sintético"/"Credor Sintético"), not private captures.
- **Secrets / dependencies / errors:** no `process.env`, tokens, absolute user paths, or console/error leakage in the budget surface; `package.json:28` still pins the official SheetJS 0.20.3 tarball, `chart.js` is pinned at `4.4.7`, no `xlsx@0.18.5`, and no new packages were added. I did not run git, so the ignore-rule confirmation above is static rather than `git check-ignore`-verified.
