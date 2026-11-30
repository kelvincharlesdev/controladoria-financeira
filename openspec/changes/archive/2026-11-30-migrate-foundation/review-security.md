# Security review — migrate-foundation

- **Change:** `migrate-foundation`
- **Date:** 2026-11-30
- **Checks:** typecheck PASS; lint PASS; test PASS (14 tests, 2 files); build PASS (static export)
- **Reviewer verdict:** PASS

---

# Security review — migrate-foundation

Verdict: PASS

## Summary

The foundation change meets the security bar for a local, single-user static export: real workbooks, private fixtures/golden captures, the legacy HTML, `.env*`, build output, and dependencies are excluded from git, and `out/` contains no spreadsheet or JSON artifacts. Layer linting blocks React/Next/Node/browser access from `core/`, the review agents are read-only with private-path denials, and the archive gate requires two green reports. No BLOCKER or HIGH findings were identified. The remaining items are supply-chain and defense-in-depth hardening below the FAIL threshold.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| MEDIUM | `pnpm-lock.yaml:2231` | The SheetJS tarball is version-pinned but not integrity-pinned, so installs trust whatever bytes the CDN returns. | `resolution: {tarball: https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz}` has no `integrity:` field, while registry entries in the lockfile carry one; `package.json:27` references the same URL. | Verify the artifact out-of-band, record its SHA-512 `integrity` in the lockfile (or vendor a checksummed copy), and fail installs on mismatch. |
| LOW | `scripts/derive-6h.mjs:37,51` | Error messages interpolate raw `input`, so invoking the script with an absolute path can print an absolute user path; the success log at line 94 already uses `path.relative`. | `throw new Error(\`Debt sheet not found in ${input}.\`)` and the equivalent at line 51, versus the relative-path `console.log` at line 94. | Wrap both interpolations with `path.relative(process.cwd(), input)`. |
| LOW | `.gitignore:34-38` | The workbook ignore list covers xlsx/xls/xlsm/csv/ods but omits less-common containers such as `*.xlsb`, `*.tsv`, and `*.parquet`. | Only those five extensions are ignored globally; `planilhas/` and the private dirs are fully ignored, so this matters only for real data placed elsewhere. | Add the missing spreadsheet/table extensions (or a broader spreadsheet glob with explicit synthetic un-ignores) and note the policy in `AGENTS.md`. |
| LOW | `next.config.ts:3-10` | The static-export config sets no security headers; if `out/` is ever served beyond localhost there is no CSP, nosniff, or referrer policy. | Config contains only `output`, `reactStrictMode`, `trailingSlash`, and `images`. | Document required host-level headers (CSP without inline script, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`) in `AGENTS.md`/deploy notes; keep it local-only otherwise. |

## Privacy check

`git check-ignore` confirms `legacy/`, `planilhas/`, `tests/fixtures/private/*`, `tests/golden/private/*`, common workbook/CSV/ODS formats, `.env`/`.env.*`, `node_modules/`, `out/`, and `*.tsbuildinfo` are ignored; `tests/golden/**/*.json` is ignored by default with only `*.synthetic.json` re-included. No `public/` directory exists, and the built `out/` tree contains only HTML/text assets with no `.xlsx`, `.xls`, `.xlsm`, `.csv`, `.ods`, or `.json` files. Both reviewer agents deny `legacy/**`, `planilhas/**`, private fixture/golden paths, spreadsheet/CSV/ODS files, and `.env*`, and are denied edit, bash, network, and subagents. No secrets or absolute user paths were found in `app/`, `core/`, `types/`, or the committed configs; `tests/helpers/golden.ts` reports only the caller-supplied relative name, and the derive script logs relative paths. The only privacy-adjacent gap is the unlisted spreadsheet extension noted above, which is hardening rather than current exposure.
