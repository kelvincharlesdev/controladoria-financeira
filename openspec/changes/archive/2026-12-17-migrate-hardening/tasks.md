## 1. Dialog focus and live regions

- [x] 1.1 Add `src/hooks/use-dialog-focus.ts` with a shared focus-containment hook: initial focus, Tab/Shift+Tab wrap, Escape handling, body scroll lock/restore, and previous-focus restore; export it from the hooks barrel.
- [x] 1.2 Add a pure `nextFocusIndex(activeIndex, count, shiftKey)` helper beside the hook and a colocated spec covering forward wrap, backward wrap, single-control, and empty/sentinel cases.
- [x] 1.3 Refactor `ImportPanel` to use `useDialogFocus` with its trigger ref, keeping Escape disabled while busy and returning focus to "Importar planilhas" on close.
- [x] 1.4 Refactor `DelinquencyRecurringDialog` to remove its local `useDialogFocus` and use the shared hook without changing its visible behavior.
- [x] 1.5 Make `Toast` always render its fixed `role="status"` / `aria-live="polite"` container and conditionally render the message and dismiss button inside it.
- [x] 1.6 Make `ImportDialog` keep a polite status region mounted for notices and errors for the dialog's open lifetime, avoiding duplicate announcements.
- [x] 1.7 Add/extend static-render specs for the toast status container, the dialog's mounted live region, and `nextFocusIndex`.

## 2. Shell and document accessibility

- [x] 2.1 Add a pt-BR "Pular para o conteúdo" skip link as the first focusable element in `AppShell`, visible on focus, targeting `#main-content`.
- [x] 2.2 Give the `main` landmark `id="main-content"` and `tabIndex={-1}` so the skip link moves focus into the page area.
- [x] 2.3 Add an `aria-live="polite"` sr-only status that announces the active tab's pt-BR title when the active key changes, without moving focus.
- [x] 2.4 Add a shared `:focus-visible` outline in `src/app/globals.css` for links, buttons, selects, inputs, and focusable controls.
- [x] 2.5 Add the missing `<caption>` to the indicator-history table and confirm every table/chart still exposes an accessible name.
- [x] 2.6 Extend the `AppShell` spec to assert the skip link, `main-content` target, live announcement region, and preserved `aria-current` behavior.

## 3. Chart runtime resilience and performance

- [x] 3.1 Add `src/components/chart-canvas/chart-runtime.ts` with a cached lazy loader that imports `chart.js` and registers only `BarController`, `LineController`, `CategoryScale`, `LinearScale`, `BarElement`, `LineElement`, `PointElement`, `Tooltip`, `Legend`, and `Filler`.
- [x] 3.2 Update `ChartCanvas` to construct charts through the shared runtime instead of `chart.js/auto`.
- [x] 3.3 Add chart load/construction failure handling that renders a pt-BR `role="status"` message in the figure while retaining the accessible label and summary.
- [x] 3.4 Detect `prefers-reduced-motion: reduce` in the chart effect and pass `animation: false`; add an optional `animation` parameter to `buildOptions` defaulting to the current animated behavior.
- [x] 3.5 Memoize the parsed chart configuration and ensure previous chart instances are destroyed and the failure state resets when the configuration changes.
- [x] 3.6 Extend `chart-canvas` specs for the registered component list, the `animation` option, and the failure-fallback rendering.

## 4. Error boundaries and persistence feedback

- [x] 4.1 Add `src/components/error-boundary/` as a class error boundary with a presentational pt-BR fallback (`role="alert"`, explanation, "Tentar novamente") and a reset action that only remounts the page.
- [x] 4.2 Wrap the active page area in `AppShell` with the error boundary so the top bar, navigation, and base summary remain usable after a screen failure.
- [x] 4.3 Add `src/app/error.tsx` and `src/app/global-error.tsx` client fallbacks with pt-BR copy and a reload action, compatible with the static export.
- [x] 4.4 Track persistence write failure in `AppDataProvider`, expose it plus a dismiss action through the context and a `usePersistenceWarning` hook, and show it at most once per session.
- [x] 4.5 Add a dismissible pt-BR persistence warning banner in `AppShell` (or a small notice component) without changing the storage key, envelope, or restore behavior.
- [x] 4.6 Add specs for the error fallback component/state and the persistence warning banner; keep the existing storage tests green.

## 5. Engine import guards

- [x] 5.1 Extend `eslint.config.mjs` to forbid static `chart.js` imports outside `src/components/chart-canvas/` and static `xlsx` imports outside `src/core/import/`, with explicit allowances for specs, tests, and scripts.
- [x] 5.2 Confirm `ChartCanvas` loads the chart runtime dynamically and `ImportPanel` loads the import engine dynamically; run lint to prove the guards pass on allowed code.

## 6. Documentation and final parity

- [x] 6.1 Add a root `README.md` covering overview, requirements, install/dev scripts, the `pnpm verify` gate, serving the static `out/` export, architecture/layer rules, data privacy, import behavior, and the manual parity checklist pointer.
- [x] 6.2 Add `docs/manual-parity.md` with checklist rows for all seven screens plus import, persistence, keyboard/focus, reduced motion, and responsive behavior, including result and review-date fields.
- [x] 6.3 Perform the manual parity pass against the legacy dashboard and the static export, recording results without real names, workbook filenames, or amounts.
- [x] 6.4 Verify the docs and static output contain no private fixtures, real workbooks, or real financial values.

## 7. Verification

- [x] 7.1 Run `pnpm typecheck` and fix any type errors.
- [x] 7.2 Run `pnpm lint` and resolve boundary, unused, jsx-a11y, and engine-import findings.
- [x] 7.3 Run `pnpm test` and confirm the existing golden/parity suites and the new hardening specs pass.
- [x] 7.4 Run `pnpm build` and confirm the static export succeeds.
- [x] 7.5 Manually verify keyboard traversal, focus containment/return in both dialogs, tab-change announcement, chart failure fallback, reduced-motion charts, and the persistence warning.
- [x] 7.6 Run `/opsx-review` and address any BLOCKER/HIGH findings before archive.
