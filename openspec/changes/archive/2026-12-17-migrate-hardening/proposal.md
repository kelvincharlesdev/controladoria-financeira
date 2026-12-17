## Why

All seven screens, the import path, persistence, and the pure domain have landed, but
the app still needs its closing hardening pass. A render error currently blanks the
active screen, charts fail silently when Chart.js cannot load, the import dialog does
not fully contain keyboard focus, the chart runtime pulls the full Chart.js bundle,
and the repo has no README or recorded manual parity checklist. The roadmap cannot
close until accessibility, performance, error states, documentation, and a final
parity review are complete.

## What Changes

- **Resilient rendering**: add a page-level React error boundary that keeps the header,
  navigation, and base summary usable when a screen throws, with a pt-BR fallback and
  a "Tentar novamente" retry; add route-level `error.tsx` and `global-error.tsx`
  fallbacks compatible with the static export.
- **Chart runtime hardening**: load Chart.js once through a shared runtime that
  registers only the controllers/elements/scales/plugins actually used, surface a
  pt-BR status instead of a silently blank canvas when the runtime fails, and disable
  chart animation when the user prefers reduced motion.
- **Dialog and live-region accessibility**: give the import dialog the same keyboard
  containment as the recurring-creditor dialog (Tab/Shift+Tab cycle, Escape,
  focus return, background scroll lock) via one shared dialog-focus helper, and keep
  polite live regions mounted so error, notice, and toast messages are announced.
- **Document accessibility**: add a skip link to the main content, make `main` a
  focus target, announce the active screen through an `aria-live` status on tab
  change, add consistent `:focus-visible` styling, and fill the missing table caption
  in the indicator history.
- **Persistence feedback**: when saving to `localStorage` fails, keep running in
  memory and show a dismissible pt-BR warning that changes may not be saved.
- **Performance guards**: keep Chart.js and SheetJS out of the initial route chunk and
  add lint guards that prevent static imports of those engines outside their allowed
  modules.
- **Documentation and final parity**: add a root `README.md` and a committed
  `docs/manual-parity.md` checklist covering all seven screens, import, persistence,
  keyboard access, reduced motion, and responsive behavior, with recorded results.
- **Non-goals**: no calculation, threshold, label, or formatting changes; no new
  screens, data editing, dark mode, redesign, exports, backend, or persistence-shape
  changes; no Playwright, Cypress, or axe; no real workbooks, private captures, or
  real financial values in docs, tests, screenshots, or commits.

## Capabilities

### New Capabilities

- `app-hardening`: cross-cutting production hardening — resilient screen rendering,
  chart runtime loading/failure/reduced-motion behavior, performance import guards,
  and the documented manual parity verification.

### Modified Capabilities

- `app-shell`: adds a skip link, a focusable `main` target, tab-change announcement,
  and durable focus-visible styling while keeping the seven tabs and labels unchanged.
- `import-panel`: extends the accessible dialog contract with focus containment,
  background scroll locking, and always-mounted polite live regions.
- `app-persistence`: surfaces a non-blocking warning when a storage write fails, while
  keeping the existing fallback-to-current-or-seed behavior.

## Impact

- Modified: `src/containers/app-shell/` (skip link, main target, live announcement,
  page error boundary, persistence warning), `src/containers/import-panel/` (shared
  dialog focus and scroll lock), `src/components/import-dialog/` and
  `src/components/toast/` (persistent live regions), `src/components/chart-canvas/`
  (shared runtime, failure state, reduced motion), `src/blocks/delinquency-recurring-dialog/`
  (reuse the shared dialog helper), `src/blocks/indicator-history/` (table caption),
  `src/state/app-data/` (context/provider write-failure flag), `src/hooks/` (dialog
  focus and warning hooks), `src/app/` (`error.tsx`, `global-error.tsx`),
  `src/app/globals.css` (focus-visible base style), and `eslint.config.mjs` (engine
  import guards).
- New code: `src/components/error-boundary/`, `src/components/app-notice/` (or an
  equivalent dismissible warning unit), and `src/components/chart-canvas/chart-runtime.ts`.
- Documentation: new `README.md` and `docs/manual-parity.md`; no real data included.
- Dependencies: none added or upgraded; Chart.js 4.4.7 and SheetJS 0.20.3 stay pinned.
- Unchanged: domain calculations, parsers, import contract, persistence envelope and
  migrations, seed, all seven screens' content, labels, thresholds, and Intl formatting.
