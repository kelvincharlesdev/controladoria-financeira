# Security Review

- **Change**: migrate-page-indicators
- **Date**: 2026-12-12
- **Checks**: typecheck PASS · lint PASS · test PASS (101 files, 470 passed / 1 skipped) · build PASS
- **Verdict**: PASS

# Security Review — `migrate-page-indicators`

Verdict: PASS

## Summary

The Indicadores screen is a read-only analytical surface over already-validated provider
data. It adds no parsing, persistence, network, or dependency surface. Spreadsheet- and
seed-derived strings reach the DOM only as escaped React text nodes or as Chart.js
`<canvas>` labels; no unsafe HTML sink exists. Persistence continues to be decoded and
validated by Zod in `AppDataProvider`. No BLOCKER, HIGH, or MEDIUM findings were
identified; one pre-existing LOW is restated below.

## Findings

| Severity | File:line                                                                                                                                         | Problem                                                                                                                                                                                                                              | Evidence                                                                                                                           | Fix                                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| LOW      | `src/blocks/indicator-kpis/indicator-kpis.tsx:42,45,48`; `src/blocks/indicator-insights/indicator-insights.tsx:32-33`; `src/blocks/managerial-*/` | Spreadsheet-derived indicator names and insight text reach the DOM as escaped text, so bidi/zero-width control characters in a crafted workbook could visually spoof labels (display integrity only; React escapes HTML, so no XSS). | `normalizeText` strips accents/case only; control-character stripping is applied to the workbook basename, not to indicator names. | Optional hardening: strip bidi/zero-width control characters when values enter state/import. Pre-existing and out of scope. |

## Privacy check

- **Ignored paths:** `.gitignore` ignores `out/`, `planilhas/`, `tests/fixtures/private/*`
  (except `.gitkeep`), private golden captures, `legacy/`, and workbook/CSV/ODS
  extensions, with synthetic-only un-ignores. The only committed golden files are
  `tests/golden/import.synthetic.json` and `tests/golden/domain.synthetic.json`.
- **Bundle exclusion:** `next.config.ts` uses `output: "export"`; `src/app/` contains only
  `page.tsx`, `layout.tsx`, and `globals.css` (no API routes). No `public/` or `out/`
  artifacts are committed, and no `src` file imports `tests/fixtures/private`,
  `tests/golden`, `planilhas/`, or `legacy/`.
- **Rendering is escaped:** all new blocks render user/spreadsheet strings through React
  children; the new chart models pass labels/data to `<canvas>`. A repo-wide search of
  `src` found no `dangerouslySetInnerHTML` or `innerHTML` assignment, so `escapeHtml` is
  not needed on these paths.
- **Persistence stays validated:** indicator data is constrained by the Zod indicator
  contract; `localStorage` is decoded through `appDataSchema` and the v11 migration. The
  new selector in `src/state/app-data/indicators.ts` is read-only and never touches
  `localStorage`.
- **No secrets, no dependency change:** no `process.env`, tokens, or absolute user paths
  in the change; `package.json` still pins the official SheetJS `0.20.3` tarball and
  `chart.js` `4.4.7`; the lockfile contains no `xlsx@0.18.5`, and this change adds no
  packages.
- **Fixture contents:** the new specs use `DEMO_DATA` and synthetic round values
  (`Liquidez Corrente` seed, generic insight strings), not private captures.
