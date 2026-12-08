# Security review — migrate-page-home

**Verdict: PASS**

Reviewer: `security-reviewer` (read-only) plus deterministic checks.
Date: 2026-12-08.

## Deterministic checks

- `pnpm typecheck` — pass
- `pnpm lint` — pass (`--max-warnings=0`)
- `pnpm test` — pass (54 files, 275 tests, 1 pre-existing skip)
- `pnpm build` — pass (static export)

No BLOCKER or HIGH findings.

## Summary

The Início screen is a read-only view over provider-held data. Spreadsheet-derived
strings render through React text nodes and Chart.js draws series on a `<canvas>`;
there is no `dangerouslySetInnerHTML` or `innerHTML` in the added code. Chart.js is
loaded through a lazy `import("chart.js/auto")` inside `useEffect`, so neither the
static export nor `renderToStaticMarkup` executes it or touches `window`/`document`
during render. Persistence remains behind the single `AppDataProvider` writer and
the UI reads only through hooks. `chart.js` is pinned exactly to 4.4.7 with its
single expected `@kurkle/color` transitive.

## Findings

| Severity | File | Finding | Resolution |
| --- | --- | --- | --- |
| LOW | `src/components/chart-canvas/chart-canvas.tsx` | A failed lazy chart import is swallowed silently. | Accepted/improved: added `.catch(() => undefined)` to prevent an unhandled rejection; the canvas keeps its `aria-label` and `sr-only` summary as a text fallback. Optional future hardening could surface a visible "gráfico indisponível" state. |

## Privacy check

- `.gitignore` ignores `planilhas/`, `tests/fixtures/private/`,
  `tests/golden/private/`, the legacy HTML, and real workbook extensions; the home
  specs use only the synthetic `DEMO_DATA` seed and inline synthetic values.
- No `public/` directory and `output: "export"`; nothing copies workbooks or
  private fixtures into `public/` or `out/`.
- No new network calls, tokens, secrets, `process.env`, or absolute user paths in
  the added code.

## Boundary and trust-boundary notes

- Layering intact: container imports blocks + hooks; blocks import components,
  `@/core/format`, and `@/types`; `state/app-data/home.ts` imports `core/domain`;
  `hooks/home.ts` imports state; `period.ts` imports only `@/types`. The
  boundaries policy was not weakened.
- Single writer: no added file reads or writes `localStorage`; the home screen is
  read-only through `useHomeView`/`useActiveMonths`.
- Static-export safe: `chart-canvas.tsx` is `"use client"`, defers Chart.js to an
  effect, guards cleanup with `cancelled`/`destroy()`, and renders only
  `<figure>/<canvas>/<figcaption>` during render.
- Dependency pinning: `chart.js` exact `4.4.7` with integrity in the lockfile; no
  `xlsx@0.18.5` fallback (SheetJS remains the official 0.20.3 tarball).
