# Review Security — migrate-page-revenue-expenses

- Change: `migrate-page-revenue-expenses`
- Date: 2026-12-09
- Checks: `pnpm typecheck` PASS; `pnpm lint` PASS; `pnpm test` PASS (368 passed, 1 skipped); `pnpm build` PASS
- Verdict: PASS

---

## Security review — `migrate-page-revenue-expenses`

**Verdict: PASS**

**BLOCKER: 0 · HIGH: 0 · MEDIUM: 0 · LOW: 1**

### Summary

The change is a read-only analytical screen consuming already-validated provider
data through a state selector/hook and pure domain helpers. No dangerous HTML
sinks, direct `localStorage` access, secrets, private-fixture references, or new
dependencies were introduced. SheetJS remains the pinned official 0.20.3
tarball. Spreadsheet-derived strings (channel, DRE, category) are rendered as
React text children, which React escapes, so there is no XSS path. The only gap
is a defense-in-depth display-hardening item that matches the app's existing
pattern.

### Findings

| Severity | File:line                                                                                                                                                                                                                                | Problem                                                                                                                                                                                                           | Evidence                                                                                                                                                                                                                                                      | Fix                                                                                                |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| LOW      | `src/blocks/revenue-channels/revenue-channels.tsx:64`; `src/blocks/revenue-expenses-filters/revenue-expenses-filters.tsx:82`; `src/blocks/expense-diagnostics/expense-diagnostics.tsx`; `src/blocks/revenue-compare/revenue-compare.tsx` | Spreadsheet-derived names are placed directly in the DOM without stripping bidi/zero-width/C0 control characters, so a crafted workbook could visually spoof a label (display integrity only; no code execution). | Names flow from `revenue.channels[].channel`, `expenseGroups[].dre`, and `.category` into JSX text nodes; `escapeHtml` is unused and the import's `stripControlCharacters` only covers file basenames. Mirrors existing rendering of creditor/category names. | Optional: strip bidi/zero-width control chars at the state boundary. Out of scope for this change. |

### Privacy check

- **Ignored private paths:** `.gitignore` ignores `planilhas/`, `tests/fixtures/private/*`, `tests/golden/**/*.json` (except synthetic), `tests/golden/private/*`, `legacy/`, and workbook/CSV/ODS extensions. No changed file references those paths.
- **Bundle exclusion:** no `public/`; `out/` contains only static export files with no workbooks. The build renders only the synthetic `DEMO_DATA` seed; no build step reads `tests/` or `planilhas/`.
- **Private data in the change:** artifacts and new specs use only `DEMO_DATA`/synthetic values; no private fixture, golden capture, absolute path, or legacy file is referenced.
- **Secrets:** none; no tokens, credentials, env values, or absolute user paths.
- **Persistence boundary:** no new storage access. `localStorage` remains confined to `src/state/app-data/storage.ts` via the single writer; restore validates with Zod. `buildRevenueExpensesView` is a pure read-only selector.
- **Prototype pollution:** aggregation uses `Map`/`Set`/arrays and fixed object-literal keys; no dynamic assignment from parsed data. No new pollution vector.
- **XSS:** no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `document.write`, or `insertAdjacentHTML` in `src/`; chart configs render to `<canvas>`; untrusted text reaches the DOM only as escaped JSX children.
