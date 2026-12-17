## Context

This is roadmap change 13, depending on changes 1–12. The seven screens, the
provider/reducer, the v12 envelope and v11 migration, the import pipeline, and the
pure domain are complete. The remaining gap is production hardening:

- `AppShell` renders the active page directly; a thrown render error unmounts the
  route and leaves a blank screen with no recovery.
- `ChartCanvas` dynamically imports `chart.js/auto` and swallows load failures with
  `.catch(() => undefined)`, so a failed or blocked runtime produces an unexplained
  blank canvas and pulls the full Chart.js auto bundle.
- The import dialog handles Escape and focus return in `ImportPanel`, but does not
  contain Tab focus, lock background scrolling, or keep its feedback live regions
  mounted; the recurring-creditor dialog already has a local focus trap.
- The shell has a labeled navigation landmark and `aria-current`, but no skip link,
  no focusable `main` target, no announcement when the active screen changes, and no
  shared focus-visible treatment.
- `persistAppData` reports write success/failure, but the provider ignores the result,
  so a quota or privacy-mode failure is invisible.
- There is no README and no recorded final manual parity review.

Constraints: static export (`output: "export"`), no server, single local user, tests
in Node with `renderToStaticMarkup`, no Playwright/Cypress/axe, and the legacy
dashboard remains the behavior reference for calculations, labels, and formatting.
The legacy file has no meaningful accessibility, error-recovery, or documentation
layer, so hardening adds behavior where the legacy is silent; it must not alter the
legacy financial content.

## Goals / Non-Goals

**Goals:**

- Keep the shell usable when a screen throws, with a recoverable pt-BR fallback.
- Make chart failure visible and reduce Chart.js bundle/runtime cost; respect
  `prefers-reduced-motion`.
- Complete keyboard/focus accessibility for both dialogs and the shell, and keep live
  region announcements reliable.
- Surface persistence write failures without data loss or crashes.
- Guard the engine import boundaries against regressions.
- Document setup/verification and record a final manual parity checklist for all
  seven screens without exposing real data.

**Non-Goals:**

- Changing calculations, thresholds, labels, legacy copy, or Intl formatting.
- New screens, editing, exports, dark mode, redesign, backend, or persistence-shape
  changes.
- Adding jsdom, Testing Library, Playwright, Cypress, axe, or a bundle-analyzer
  dependency.
- Committing or documenting real workbooks, fixture names, captures, or amounts.

## Decisions

### 1. Page-level error boundary plus route-level fallbacks

Add `src/components/error-boundary/` as a class component (React error boundaries
need `getDerivedStateFromError`/`componentDidCatch`) with a presentational pt-BR
fallback: an `role="alert"` heading, a short explanation, and a "Tentar novamente"
button that resets the boundary state. `AppShell` wraps only the active page area, so
the top bar, navigation, and base summary survive a screen failure. Add
`src/app/error.tsx` for segment-level failures and `src/app/global-error.tsx` for
layout failures; both are client components with pt-BR copy and a reload/retry
action.

Do not reset application data from the fallback: retrying remounts the page with the
current provider data, and a fatal shell failure offers a reload. Rationale: a render
bug should not silently discard the user's imported base. Alternatives: rely only on
Next's `error.tsx` (replaces the whole UI and loses the shell), or reset to the seed
(destructive and surprising).

### 2. One shared dialog-focus hook

Move the recurring-dialog focus logic into `src/hooks/use-dialog-focus.ts` so the
import panel (a container) and the recurring dialog (a block) can both use it. The
hook receives `open`, `onClose`, and refs, and on open it: focuses the first target
(or a supplied initial ref), traps Tab/Shift+Tab inside the dialog, closes on Escape,
saves and restores the previous `document.body` overflow, and restores focus to the
previously focused element. `ImportPanel` keeps its explicit trigger ref so focus
returns to "Importar planilhas"; `AppShell`-level content is not made `inert` because
the fixed overlay plus trap and `aria-modal` already contain keyboard and AT
navigation.

Extract a pure `nextFocusIndex(activeIndex, count, shiftKey)` helper for deterministic
unit tests; full traversal stays a manual keyboard check because tests run in Node.

Rationale: `components/` may not import `hooks/` under the boundary policy, and a
container/block hook path is the sanctioned way to share client behavior. Alternatives:
duplicate the trap again (drift), widen the boundaries (forbidden), or portal/inert the
whole shell (larger structural change than the hardening requires).

### 3. Always-mounted polite live regions

Change `Toast` to always render a fixed `role="status"` / `aria-live="polite"`
container and only conditionally render its message and dismiss control inside it.
Change `ImportDialog` to keep a polite status region mounted for notices and errors,
with error content also carrying `role="alert"` semantics only if it does not double
announce. Keep `aria-busy` on the dialog while processing.

Rationale: assistive technology may miss a live region that is inserted at the same
time as its text. Alternatives: keep conditional regions (current, unreliable
announcements) or move all feedback to an app-level announcer (more plumbing).

### 4. Document navigation and focus treatment

Add a skip link as the first focusable element in `AppShell`, targeting
`<main id="main-content" tabIndex={-1}>`. Add an `aria-live="polite"` sr-only status
that announces the active tab title when the active key changes, without moving focus
away from the navigation. Add a base `:focus-visible` outline in `globals.css` so all
native buttons, selects, and inputs share a visible focus ring; leave existing
per-component styling intact. Add the missing `<caption>` to the indicator-history
table and audit the remaining tables/charts for names.

Rationale: skip links and a focusable main are standard for SPA-style tab shells, and
a single CSS base avoids touching dozens of components. Alternatives: focus the page
`h1` on every tab change (disorienting and changes keyboard flow), or add focus
utility classes to every control (high-churn and easy to miss).

### 5. Shared Chart.js runtime with selective registration

Replace `import("chart.js/auto")` with a module-level lazy loader in
`src/components/chart-canvas/chart-runtime.ts` that imports `chart.js`, registers only
`BarController`, `LineController`, `CategoryScale`, `LinearScale`, `BarElement`,
`LineElement`, `PointElement`, `Tooltip`, `Legend`, and `Filler`, and returns the
`Chart` constructor. The promise is cached so every chart shares one load and one
registration pass.

`ChartCanvas` gains an explicit failure state: if the runtime import or chart
construction fails, it renders a pt-BR `role="status"` message under the figure and
keeps the accessible label/figcaption; it never leaves a blank canvas unexplained.
It also reads `window.matchMedia("(prefers-reduced-motion: reduce)")` in the effect and
passes `animation: false` into the options when reduced motion is requested. The
option builder gains an optional `animation` parameter defaulting to the current
animated behavior, so existing chart specs and visuals are unchanged.

Rationale: the current auto import registers every Chart.js feature and the failure is
silent. Alternatives: keep `chart.js/auto` (larger bundle, no resilience) or import
Chart.js statically (breaks SSR/static rendering and initial chunk goals).

### 6. Persistence write-failure warning

`AppDataProvider` tracks a boolean `persistenceFailure` set the first time
`persistAppData` returns `false` after hydration; it exposes the flag plus a dismiss
action through the context and a `usePersistenceWarning` hook. `AppShell` renders a
dismissible amber banner: the app keeps working in memory, but changes may not be
saved. Successful writes do not clear the warning automatically (it is session-scoped
and dismissible) so a single dismiss does not hide a recurring condition.

Rationale: storage failures are already contained by the store but invisible; a
non-blocking warning informs the user without introducing a hard error or touching the
persisted shape. Alternatives: keep silent (current), throw (breaks the app), or
retry writes aggressively (no benefit).

### 7. ESLint import guards for engines

Extend `eslint.config.mjs` with `no-restricted-imports` rules that forbid static
`chart.js` imports outside `src/components/chart-canvas/` and static `xlsx` imports
outside `src/core/import/`, with explicit allowances for colocated specs and
`scripts/`. Chart.js must stay dynamic inside `ChartCanvas`; SheetJS must stay behind
the dynamically imported import engine so it is not in the initial route chunk.

Rationale: deterministic guard without a new dependency. Alternatives: a bundle
analyzer or a source-scanning test (not installed / brittle).

### 8. Documentation and final parity checklist

Add a root `README.md` covering overview, requirements, install/dev/verify scripts,
architecture and layer rules, data/privacy, import behavior, static export/serving the
`out/` directory, and a pointer to the manual parity checklist. Add
`docs/manual-parity.md` with per-screen checks (Início, Inadimplência, Faturamento×
Despesas, Orçamento×Realizado, Indicadores, Endividamento, Precificação) plus import,
persistence, keyboard/focus, reduced motion, and responsive checks, each with a
result/date column. The checklist uses synthetic examples only and explicitly forbids
pasting real names or amounts.

Rationale: the roadmap requires documentation and a final parity review, and the
existing `AGENTS.md` is agent-focused rather than user-facing. Alternatives: extend
`AGENTS.md` only (not discoverable for a human operator) or skip docs (roadmap not
done).

### 9. Testing strategy

- Pure helpers: unit specs for `nextFocusIndex`, reduced-motion resolution, and the
  chart option `animation` flag.
- Presentational: `renderToStaticMarkup` specs for the error fallback, persistence
  warning banner, toast/live-region structure, dialog live regions, and the skip
  link/main-target markup.
- Runtime guards: extend chart-canvas specs for the registered component list and the
  failure fallback rendering path that can be exercised without a DOM.
- Existing suites must remain green, including all golden parity specs; no calculation
  or formatting expectations change.
- Manual: keyboard traversal of nav/filters/both dialogs, Escape/focus return, screen
  reader announcement of tab changes and import feedback, reduced-motion chart render,
  forced chart failure (offline dynamic import), and responsive widths.
- Gate: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then `/opsx-review`.

### 10. No intentional behavior or parsing divergence

Hardening does not touch parsers, the import contract, thresholds, or copy. The only
new user-facing strings are the pt-BR error/fallback/warning messages, which are new
states rather than changes to legacy content. Any parity difference found during the
manual review is fixed rather than documented away.

## Risks / Trade-offs

- [Selective Chart.js registration misses a needed component] → Register every element
  used by existing charts (bar/line/point, Filler for area fills, both scales, tooltip,
  legend) and run all chart/page specs plus the manual chart review; a missing
  registration shows up immediately as a failed chart.
- [Error boundary only catches render/lifecycle errors, not event handlers or async
  work] → Keep import and chart failures handled locally; the boundary is a last
  resort. Document this in the design and fallback copy.
- [Focus trap can fight the native file picker] → Only trap Tab/Escape while the dialog
  is open and not busy; keep the file input in the focusable set and verify manually.
- [Body scroll lock conflicts between dialogs] → Save and restore the previous
  `overflow` value in the shared hook; close the previous dialog before opening another.
- [Duplicate live-region announcements] → One message region per context, no nested
  `aria-live` containers, and polite (not assertive) announcements for success.
- [Reduced-motion detection differs across browsers] → Detect `matchMedia` defensively;
  default to animation when unavailable and let the user's OS preference win when
  present.
- [ESLint guard blocks an intentional static import] → Scope exceptions to specs and
  scripts; chart-canvas is the only UI module allowed to load Chart.js, and core/import
  is the only place for SheetJS.
- [Docs accidentally include real data] → Use synthetic values, link to the golden
  privacy rules, and review the diff before commit.

## Migration Plan

1. Add `use-dialog-focus`, apply it to the import panel and recurring dialog, and
   switch toast/import feedback to always-mounted live regions.
2. Add the skip link, focusable main, tab announcement, focus-visible base style, and
   the missing indicator-history caption.
3. Add the chart runtime, selective registration, failure fallback, reduced-motion
   handling, and the chart option flag with specs.
4. Add the page error boundary, route error fallbacks, and the persistence warning
   through the provider/context/hook and shell banner.
5. Add the ESLint engine guards.
6. Add `README.md` and `docs/manual-parity.md`; run the manual parity checklist and
   record results.
7. Run `pnpm verify`, then `/opsx-review`, and fix findings before archive.

Rollback: each area is additive and independent; revert the corresponding files. No
persisted shape, envelope key, seed, parser, or calculation changes are involved, so
rollback cannot corrupt saved data.

## Open Questions

- None blocking. Exact pt-BR wording for the error fallback and persistence warning can
  be finalized during implementation as long as it is consistent, non-technical, and
  does not claim data was saved. The checklist path is fixed at
  `docs/manual-parity.md`.
