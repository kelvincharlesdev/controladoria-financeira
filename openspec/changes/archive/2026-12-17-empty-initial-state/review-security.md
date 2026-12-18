# Security Review — `empty-initial-state`

- **Change:** `empty-initial-state`
- **Date:** 2026-12-17
- **Reviewer:** `security-reviewer`
- **Checks:** `pnpm typecheck` PASS, `pnpm lint` PASS (0 warnings), `pnpm test` PASS (547 passed, 1 skipped), `pnpm build` PASS (static export); `pnpm verify` PASS. Static inspection of `out/` found no synthetic fixture markers.
- **Verdict:** PASS

## Summary

Re-confirmation after the frontend-review fixes found no BLOCKER or HIGH issues and no new security or privacy regression. The shell-owned toast, import-success callback, post-import focus move, and relocated persistence warning add no storage access, network calls, HTML sinks, environment reads, or dependencies; the empty-data predicate now checks the remaining placeholder fields and the previously reported LOW is resolved. The change continues to keep synthetic data out of runtime source and the static bundle, preserves strict import validation, and avoids persisting or allowing empty candidates to beat saved data. The table retains only the verified inherited MEDIUM and LOW hardening items from prior reviews.

## Changes since prior PASS

- `src/containers/import-panel/import-panel.tsx:44-47,145-151,183`: optional `onImportSuccess` callback delegates success feedback; local `Toast` is suppressed when supplied. Message content is still built from warning count and active month and rendered only as React text; no new storage, network, or HTML sink.
- `src/containers/app-shell/app-shell.tsx:30-50,56-59,69,85-90,116`: single shell-owned `Toast`, focus move to the `main` element via React ref, and `PersistenceWarning` moved outside the empty/populated switch. No new storage access, DOM-string injection, or data exposure.
- `src/core/empty-data/empty-data.ts:23-40` and `src/core/empty-data/empty-data.spec.ts:35-58`: `isEmptyAppData` now also checks `baseCutoffDate`, `warnings`, `revenue.months`, and `hasTargets`; the prior LOW finding is resolved.

## Reviewed files / evidence

- Change artifacts: `openspec/changes/empty-initial-state/proposal.md`, `design.md`, `tasks.md`, and `specs/{app-persistence,app-shell,import-panel,app-hardening}/spec.md`.
- Re-review delta: `src/containers/import-panel/import-panel.tsx` and spec, `src/containers/app-shell/app-shell.tsx` and spec, `src/core/empty-data/empty-data.ts` and spec.
- Contracts and empty state: `src/types/import.ts`, `src/types/app-data.ts`, `src/types/app-data.spec.ts`, `src/types/import.spec.ts`, `src/types/contracts.spec.ts`, `src/core/empty-data/empty-data.ts`, `src/core/index.ts`.
- Persistence and state: `src/core/persistence/{restore,envelope,migrate-v11}.ts` with specs, `src/state/app-data/{store,provider,storage,context,import}.ts`, `src/state/index.ts`, `src/hooks/app-data.ts`.
- UI, import path, and test isolation: `src/containers/import-panel/{files.ts,messages.ts}`, `src/components/{empty-state,base-summary,import-dialog,error-boundary}`, `src/containers/app-error/app-error.tsx`, `src/app/{page,layer,error,global-error}.*`, `tests/fixtures/synthetic-data.ts`, `tests/helpers/test-app-provider.tsx`, `tests/import-private-parity.spec.ts`.
- Config, bundle, and docs: `.gitignore`, `package.json`, `pnpm-lock.yaml`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `out/` directory and chunk inventory, `README.md`, `AGENTS.md`, `docs/manual-parity.md`.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| MEDIUM | `src/core/import/orchestrate.ts:201` (caps at `:22-27`, `:111-146`) | Inherited, unchanged: sheet/row/column/cell caps are enforced only after the full workbook is parsed, and there is no aggregate cap across sheets and files. | `XLSX.read(input.data, …)` runs at `:201` before `SheetNames.length > MAX_SHEETS` (`:217`), `workbookWithinLimits` (`:226`), and `workbookHasCells` (`:235`). Limits are per sheet (`MAX_SHEETS = 50`, `MAX_CELLS_PER_SHEET = 2_000_000`); `workbookHasCells` scans declared coordinates synchronously. Client limits (`src/containers/import-panel/files.ts:1-17`, `import-panel.tsx:24-35`) bound selection to 10 files/50 MB before reading bytes, reducing but not removing exposure. | Parse with sheet/row limits or pre-check dimensions, add aggregate sheet/cell caps across inputs, and consider a worker/chunked scan for large workbooks. |
| MEDIUM | `pnpm-lock.yaml:2240-2241` | Inherited, unchanged: SheetJS tarball is version-pinned but not integrity-pinned. | Lock entry has `resolution: {tarball: https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz}` with no `integrity:` field, unlike registry entries (e.g., `pnpm-lock.yaml:2237-2238`). `package.json:28` references the official 0.20.3 tarball; no `xlsx@0.18.5` exists in `package.json` or the lockfile. | Record the tarball SHA-512 integrity in the lockfile (or vendor a checksummed copy) so installs fail on CDN tampering. |
| LOW | `src/core/domain/indicators.ts:19-38` | Inherited, unchanged: plain-object lookup can return inherited `Object.prototype` members for crafted indicator names (read-only; not prototype pollution). | `INDICATOR_NAME_KEYS` is a `Record<string, IndicatorKey>` and `canonicalIndicatorKey` returns `INDICATOR_NAME_KEYS[nameKey] ?? null` at `:38`. Parsed indicator ids/names are constrained downstream, and no write to a prototype occurs. | Use a `Map` or `Object.hasOwn(INDICATOR_NAME_KEYS, nameKey)` before lookup. |
| LOW | `src/types/domain-common.ts:5`, `src/core/format/text.ts:9-19` | Inherited, unchanged: numeric inputs are bounded only by finiteness, not magnitude. | `finiteNumberSchema = z.number().finite()`; `toNumber` returns any finite `Number(cleaned)`. Values feed guarded arithmetic and `Intl` formatting; no crash/memory path was found. | If untrusted workbooks are in scope, add reasonable magnitude limits at the parser boundary and document accepted ranges. |

**Resolved since prior review:** the `isEmptyAppData` LOW is fixed at `src/core/empty-data/empty-data.ts:23-40`, with regression coverage at `src/core/empty-data/empty-data.spec.ts:35-58`.

## Privacy check

- **Ignore rules:** `.gitignore:20-42` ignores `planilhas/`, `tests/fixtures/private/*` (except `.gitkeep`), `tests/golden/**/*.json` with synthetic-only re-inclusions, `tests/golden/private/*`, `legacy/`, root legacy HTML, `.env`/`.env.*`, and global `*.xlsx`, `*.xls`, `*.xlsm`, `*.csv`, `*.ods` with synthetic-only exceptions.
- **Working tree:** private derived `.xlsx` fixtures are present under `tests/fixtures/private/` and are covered by both the `*.xlsx` rule and the private-directory rule; `planilhas/`, `legacy/`, and `.env*` are absent. Ignore-rule confirmation was static rather than `git check-ignore`/`git ls-files`-verified in the reviewer session.
- **Bundle exclusion (`out/`):** no `public/` directory exists. `out/` contains only static export artifacts (HTML, `.txt`, and `_next/static` JS/CSS); no `.xlsx` or `.json` artifacts are present. Greps of `out/` for synthetic fixture marker identifiers returned none after the fixes.
- **Test fixture isolation:** `tests/fixtures/synthetic-data.ts` remains outside `src/` and contains only placeholder labels and round numbers. Its only imports under `src/` are in `*.spec.ts`/`*.spec.tsx` files (and `tests/helpers/test-app-provider.tsx`); no non-spec runtime source imports it. `src/core/index.ts` exports `empty-data` and no seed.
- **Persistence and validation:** `AppData` uses the relaxed app data-quality schema (`src/types/import.ts:135-141`), while parser output still validates with strict `importedDataSchema`/`importDataQualitySchema` (`src/types/import.ts:125-162`, `src/core/import/orchestrate.ts:360-373`). `decodeEnvelope` and `migrateV11Payload` validate with `appDataSchema`; invalid/malformed payloads fall back to `EMPTY_APP_DATA`. `restoreAppData` discards empty candidates (`restore.ts:35-53`), and `persistAppData` skips persistence before hydration and for empty data (`src/state/app-data/store.ts:66-75`); storage read/write failures are caught (`storage.ts:6-34`). `buildBaseSummary` handles null metadata safely (`src/components/base-summary/summary.ts:17-24`). The shell's new success callback and focus effect do not touch storage or trust new external input.
- **XSS and static export surface:** `src/` contains no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, or equivalent HTML sinks; spreadsheet/user strings render through React text nodes, and `escapeHtml` exists (`src/core/format/text.ts:22-29`) with no unsafe sink. `XLSX.read` uses `cellHTML: false` and `cellFormula: false` (`orchestrate.ts:201-206`). `next.config.ts:4` sets `output: "export"`; `src/app/` has no route/API handlers; `src/` contains no `process.env`, `fetch`, `XMLHttpRequest`, `WebSocket`, or `document.cookie` usage. Error UI renders only hard-coded pt-BR copy and does not read or display the error object.
- **Docs and change artifacts:** `README.md`, `AGENTS.md`, `docs/manual-parity.md`, and `openspec/changes/empty-initial-state/` contain no real financial values, real creditor/institution names, private fixture paths, or personal absolute paths. No dependency or configuration changes were introduced by the fixes.

Verdict: PASS
