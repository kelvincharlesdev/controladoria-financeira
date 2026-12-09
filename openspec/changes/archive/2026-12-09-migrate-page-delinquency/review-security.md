# Review Security — migrate-page-delinquency

- Change: `migrate-page-delinquency`
- Date: 2026-12-09
- Checks: `pnpm typecheck` PASS; `pnpm lint` PASS; `pnpm test` PASS (315 passed, 1 skipped); `pnpm build` PASS
- Verdict: PASS

---

## Security review — `migrate-page-delinquency`

**Verdict: PASS**

### Summary

The change is a read-only analytical screen built from already-validated provider data; it adds no parsing, persistence, network, or server behavior. Spreadsheet-derived creditor names reach the DOM only through React text/attribute nodes (which React escapes) and canvas labels (which are not HTML), and there is no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or direct `localStorage` access anywhere in the changed surface. Dependencies are unchanged (`chart.js@4.4.7`, SheetJS official `0.20.3` tarball; no `xlsx@0.18.5`), the app remains a static export with no API routes, and committed fixtures/specs use synthetic placeholders only. No BLOCKER or HIGH issues were identified; one restated out-of-scope LOW remains.

### Findings

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| LOW | `src/blocks/delinquency-filters/delinquency-filters.tsx:95`; also `src/blocks/delinquency-ranking/delinquency-ranking.tsx:55`; `src/blocks/delinquency-recurring-dialog/delinquency-recurring-dialog.tsx:274`; `src/blocks/delinquency-concentration/chart-models.ts:25` | Spreadsheet-derived creditor names are rendered verbatim with no Unicode/bidi normalization, allowing visual spoofing (RTL override / control chars) from a malicious local workbook. | Names flow unmodified from imported `delinquency` creditors through `delinquencyCreditorNames` (`src/core/domain/delinquency.ts:141`) into `<option>` labels, table cells, dialog rows, and canvas labels. Markup is escaped by React, so this is display spoofing only, not XSS. | Optional hardening: strip bidi/control code points (or normalize NFC and reject U+202A–U+202E / U+2066–U+2069) at import or render. Known and explicitly out of scope for this change. |

### Privacy check

- **Ignored private paths:** `.gitignore:20-42` keeps `legacy/`, `planilhas/`, `tests/fixtures/private/*`, `tests/golden/**/*.json` (only `*.synthetic.json` re-included), `tests/golden/private/*`, and common workbook/CSV/ODS extensions out of git. No changed file imports those paths (grep found none).
- **Bundle exclusion:** `public/` does not exist; `out/` is absent from the working tree (build reported PASS). `next.config.ts:3-10` uses `output: "export"` with unoptimized images, and `src/app/` contains only `page.tsx`, `layout.tsx`, and `globals.css` — no API routes or server-only code.
- **No private data in the change:** the changed source and specs use synthetic placeholders (e.g. `Credor A`/`Credor B`, seed `Credor Sintético A/B` and the synthetic seed workbook name); no real creditor names, amounts, spreadsheet rows, or absolute user paths appear in the reviewed files.
- **Secrets:** no tokens, credentials, environment values, or absolute paths in the changed code; `process.env` is not referenced.
- **Persistence boundary:** the new screen reads only through `useDelinquencyView` (`src/hooks/delinquency.ts:10-14`) → `buildDelinquencyView` (`src/state/app-data/delinquency.ts:93`), and restores nothing itself. `localStorage` remains confined to `src/state/app-data/storage.ts:31`, with restore validation owned by the unchanged `restoreAppData`/Zod path consumed in `store.ts:70`.
- **Prototype pollution:** aggregation uses `Map`/`Set` (`src/core/domain/delinquency.ts:85`, `:144`), and dynamic object keys are never built from creditor names, so no pollution vector is introduced.
- **XSS:** no `dangerouslySetInnerHTML`/`innerHTML` in `src`; all creditor text is rendered as React children/attributes, and chart labels/tooltips run on canvas.

*Scope note: I reviewed files only (no commands run). Post-review changes were confirmed limited to presentation/legend/default/test/spec wording; no import, canonicalization, persistence, or dependency changes were present.*
