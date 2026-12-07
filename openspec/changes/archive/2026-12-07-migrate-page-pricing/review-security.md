# Security review — migrate-page-pricing

**Verdict: PASS**

Reviewer: `security-reviewer` (read-only).
Date: 2026-12-06.

## Deterministic checks

- `pnpm typecheck` — pass
- `pnpm lint` — pass (`--max-warnings=0`)
- `pnpm test` — pass
- `pnpm build` — pass (static export)

No BLOCKER, HIGH, MEDIUM, or LOW findings.

## Summary

The change adds the Precificação screen entirely on top of already-validated
provider data. It introduces no parsing, no dependencies, and no new trust
boundary. Spreadsheet-derived strings (group and category names) render as React
text children; there is no `dangerouslySetInnerHTML` or `innerHTML` in `src`.
Dynamic `id`/`aria-controls` values derive from internal `price-group-N` keys, not
from workbook text. Persistence stays read-only behind the single
`AppDataProvider` writer, and the static export embeds only the synthetic
`DEMO_DATA` seed.

## Findings

None.

## Privacy check

- Ignored paths confirmed: `out/`, `planilhas/`, `tests/fixtures/private/`,
  `tests/golden/private/`, the legacy HTML, and workbook extensions are
  gitignored; only synthetic fixtures are un-ignored.
- No `public/` directory and `output: "export"`; no server secrets, API routes, or
  dynamic server behavior.
- Build-time prerender resolves to synthetic `DEMO_DATA`
  (`base-sintetica.xlsx`, synthetic creditors/channels); real `localStorage` data
  is only read post-hydration inside `useEffect`, so it is never baked into `out/`.
- New code contains no `console.*`, tokens, absolute user paths, or network calls.
- The pricing container spec asserts synthetic seed totals (15,120 / 4,860), not
  real workbook values.

## Boundary and trust-boundary notes

- Layering intact: `containers/pricing-page` imports only blocks + hooks; blocks
  import `@/core/format` + `@/types`; `state/app-data/pricing.ts` imports
  `core/domain`; `hooks/pricing.ts` imports state. The boundaries policy was not
  weakened.
- Single writer: the new pricing files never touch `localStorage`, never dispatch,
  and `usePricingView` is read-only.
- XSS safe: group/category names render as JSX text; ids/aria-controls use
  internally generated keys; no raw HTML sinks.
- No new trust boundary: no spreadsheet parsing was introduced; all `xlsx` usage
  remains in `src/core/import/*`. `package.json` still pins the official SheetJS
  `xlsx-0.20.3` tarball; there is no `xlsx@0.18.5`.
- Non-blocking robustness note: composition rows are keyed by category name; the
  parser emits unique `dre`+`category` rows, so this is not a vulnerability.
