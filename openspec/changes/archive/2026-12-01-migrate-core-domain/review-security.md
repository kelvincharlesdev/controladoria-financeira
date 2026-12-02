# Security Review

- Change: migrate-core-domain
- Date: 2026-12-01
- Checks: typecheck PASS, lint PASS, test PASS (76 tests / 14 files), build PASS
- Verdict: PASS

## Summary

The re-review found no `BLOCKER`, `HIGH`, or `MEDIUM` issues remaining. The change is a pure TypeScript domain layer (`src/core/domain`) plus leaf Zod contracts (`src/types`) with no UI, parsing, persistence, or network surface, so the XSS, `localStorage`, import, and static-export checklist items are not exercised by this change and are deferred by design to changes 3–4. SheetJS is the official 0.20.3 tarball, all fixtures/contracts are synthetic, and the private-data directories remain gitignored and absent from the export bundle. The `domain` Node-builtin relaxation in `eslint.config.mjs` preserves the core isolation (bare `domain` blocked via `paths`, `node:domain` via `node:*`).

## Findings

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| — | — | No findings | See notes below | — |

No findings.

## Privacy check

- **Real workbooks / private fixtures ignored:** `.gitignore:21-42` ignores `planilhas/`, `*.xlsx`/`*.xls`/`*.xlsm`/`*.csv`/`*.ods`, `tests/fixtures/private/*`, and `tests/golden/**/*.json` (only `*.synthetic.json` is unignored). Confirmed only `tests/golden/domain.synthetic.json`, `README.md`, and `.gitkeep` exist under `tests/golden/` — the synthetic file uses placeholder shape (`Credor A`/`Credor B`, round numbers), no real names or amounts.
- **Bundle exclusion:** `public/` does not exist; `out/` contains no `.xlsx`/`.json` artifacts and no absolute user paths (`kelvi`, `OneDrive`, `C:\`) nor `Credor`/golden references — only the placeholder `page.tsx` text (`out/index.html`). `next.config.ts:4` is `output: "export"`, and no `src/app/**/route.*` API routes exist.
- **No secrets / no raw-data errors:** grep of `src/` found no `process.env`, `console.*`, absolute paths, or `R$`/creditor literals; domain functions return plain values and do not embed input data in thrown messages (`tests/helpers/golden.ts` errors are test-only and cite only the fixture filename).
- **XSS:** no `dangerouslySetInnerHTML`, `innerHTML`, `document.`/`window.` usage in `src/core/domain`; `escapeHtml` exists in `src/core/format/text.ts:22-29` for future UI use.
- **Dependencies:** `package.json:27` pins `xlsx` to the official `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`; installed `node_modules/.../xlsx/package.json` reports version `0.20.3`. No `xlsx@0.18.5` present, and this change adds no packages.
- **Lint isolation:** `eslint.config.mjs:11-12` removes `domain` from the wildcard then re-adds exact bare `domain` (`eslint.config.mjs:203-208`); `node:*` remains in the group (`eslint.config.mjs:197`), so `import "node:domain"` is still blocked. Documented in `design.md:57`.
- **Scope note:** `localStorage`/v11→v12 schema-validation and import limits (size/type/rows/numeric bounds, formula handling) are explicitly out of scope for this change (`design.md:24-31`, `tasks.md`) and are not yet present; they must be re-reviewed in changes 3 and 4. Contracts do enforce `z.number().finite()` and 12-slot arrays (`src/types/domain-common.ts:5-13`, `contracts.spec.ts:104-154`) and strip unknown keys, which is adequate for this layer.

Deterministic checks (typecheck/lint/test/build = 0) are consistent with this review. No blocking security finding remains; the security gate clears once this report is recorded.
