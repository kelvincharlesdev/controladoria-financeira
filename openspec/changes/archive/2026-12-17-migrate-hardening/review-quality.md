# Quality Review — `migrate-hardening`

- **Change:** `migrate-hardening`
- **Date:** 2026-12-14
- **Checks:** typecheck PASS, lint PASS, test PASS (119 files / 537 tests passed, 1 skipped), build PASS
- **Verdict:** PASS

> Follow-up note: the MEDIUM items below (explicit `returnFocusRef` and the
> always-mounted persistence warning live region) and the documentation sign-off
> item were addressed after this review; no BLOCKER/HIGH findings were open.

Verdict: PASS

## Summary

The `migrate-hardening` change is additive, well-scoped, and honors the architecture: engine imports stay isolated (`chart.js` only via a dynamic import in `chart-canvas`; SheetJS only in `core/import` behind a dynamic import of the import engine), the provider remains the single storage writer, and `core/` is untouched. The first-review HIGHs are genuinely fixed (contrast-safe `:focus-visible` with `data-surface="dark"` overrides, `global-error.tsx` importing CSS, `PageErrorFallback` using `<h1>`, `CHART_COMPONENT_NAMES`-driven registration, extracted pure state helper, narrowed shell live-region test, grid `min-width:0` overflow fix). No BLOCKER/HIGH issues remain; the findings below are MEDIUM/LOW accessibility edge cases, documentation consistency, and minor guard-depth/maintainability notes.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
|---|---|---|---|---|
| MEDIUM | `src/hooks/use-dialog-focus.ts:57-63,91-96` + `src/containers/import-panel/import-panel.tsx:46-51,129-135` | Focus return relies on `document.activeElement` captured at open; there is no explicit trigger/return-focus ref, diverging from design decision 2 and the `import-panel` spec "Closing SHALL return focus to the 'Importar planilhas' trigger". | `ImportPanel`'s trigger `<button>` has no `ref`; the hook only accepts `initialFocusRef` and restores `previouslyFocused`. Works when the trigger is the active element (keyboard, Chromium/Firefox click) but returns focus to `body`/other when the trigger was not focused (e.g., Safari/WebKit pointer click or programmatic open). | Add a `returnFocusRef` option to `useDialogFocus` (fallback to `previouslyFocused`), and hold/set a `triggerRef` on the "Importar planilhas" button in `ImportPanel`. |
| MEDIUM | `src/containers/app-shell/app-shell.tsx:60-62` + `src/components/persistence-warning/persistence-warning.tsx:7-11` | Persistence warning is conditionally mounted together with its `role="status"` / `aria-live="polite"` text, so screen-reader announcement can be missed — inconsistent with this change's own always-mounted live-region decision for `Toast`/`ImportDialog`. | `persistence.warning ? <PersistenceWarning/> : null` inserts the live region and message in the same commit; unlike `Toast`, the region is not persistent. Spec requires an exposed warning but the a11y rationale is not applied here. | Mount a persistent polite container (or render the warning text into an always-present live region) so the unsaved-data warning is reliably announced. |
| LOW | `docs/manual-parity.md:7-8,71-75` | Sign-off row still reads `PENDING until review runs` with date `—`, and the intro references items "marked PENDING" that no longer exist. The `app-hardening` spec scenario "every checklist item has a recorded result and review date" is strictly unmet for this meta row. | Line 75 contains `PENDING`; lines 7-8 describe PENDING items that no longer appear in the tables. | After review completes, record the review-gate result/date and drop or update the stale PENDING sentence. |
| LOW | `eslint.config.mjs:29-36,95` | Engine-guard depth: `sheetEnginePattern` matches only exact `"xlsx"` (not `xlsx/*` subpaths), and the `src/components/chart-canvas/**` ignore means a static `chart.js` import inside the allowed module would not fail lint, so the "loaded dynamically" intent is not lint-enforced. | `group: ["xlsx"]` lacks `"xlsx/*"`; the restricted-import block ignores `src/components/chart-canvas/**` entirely. Spec only mandates failures *outside* allowed modules, so this is depth, not a violation. | Extend SheetJS pattern to `["xlsx", "xlsx/*"]`; optionally add a within-`chart-canvas` rule forbidding static `chart.js` imports (keeping dynamic allowed). |
| LOW | `src/components/chart-canvas/chart-canvas.tsx:230-231` | Config memoization via `JSON.stringify`→`JSON.parse` round-trip drops types and silently coerces non-JSON values (e.g., `NaN`/`Infinity` → `null`) before chart build. | `configKey = JSON.stringify({...}); config = useMemo(() => JSON.parse(configKey), [configKey])`. | Prefer a structured `useMemo` over stable primitive inputs or a dedicated equality/key helper to avoid the lossy round-trip. |

## Parity notes

Passed / confirmed by inspection and the reported deterministic checks (`pnpm typecheck`, `pnpm lint` max-warnings=0, `pnpm test` 119 files/532 passed, 1 skipped, `pnpm build` static export):
- **Labels/tabs/order**: seven tabs and legacy labels preserved in `tabs.ts`; `app-shell.spec.tsx` asserts all seven, single `aria-current="page"`, and the skip-link/main-target/live-announcement structure.
- **No financial/format drift**: no changes to calculations, thresholds, `src/core/format`, parsers, persistence envelope/key, or seed; chart builders only gain an optional `animation` flag defaulting to animated, and tick/tooltip formatting is unchanged.
- **Bundle isolation**: only dynamic `import("chart.js")` in `chart-runtime.ts`; `chart.js/auto` removed; SheetJS static imports exist only under `src/core/import/**`, reached via `await import("@/state/app-data/import")`; `store.ts` imports only the xlsx-free `active-months` subpath.
- **Data flow**: `localStorage` is referenced only in `src/state/app-data/storage.ts`; provider remains the single writer and now surfaces write failures via the pure `persistenceWarningTransition` helper (spec matches "once per session unless it clears and recurs").
- **A11y**: skip link first, focusable `#main-content` main, polite tab announcement, base `:focus-visible` with `data-surface="dark"` light ring on `TopBar`/`Toast`, indicator-history `<caption>`, shared dialog focus trap/scroll-lock, always-mounted polite regions in `Toast`/`ImportDialog`.
- **Error handling**: `ErrorBoundary` wraps only the page area (top bar, nav, `BaseSummary` survive); route `error.tsx`/`global-error.tsx` (CSS imported) render pt-BR reload/retry with no data reset.

Not evidenced / still pending:
- Actual screen-reader announcement (NVDA/VoiceOver) is not recorded; only headless Edge live-region text updates and automated specs are documented.
- Cross-browser focus-return when the import trigger is pointer-opened (WebKit/Safari) is not verified — see the MEDIUM finding above.
- The `docs/manual-parity.md` review-gate sign-off row remains `PENDING` until this review is recorded; the 1 skipped test reported by the gate is unexplained in the change artifacts.
