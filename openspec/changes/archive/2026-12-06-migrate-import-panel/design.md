## Context

Change 5 of the migration roadmap, depending on the pure import engine (change 3)
and the shell/provider (change 4). Today `importWorkbooks()` exists in
`src/core/import/orchestrate.ts` and already implements the all-or-nothing
contract, but no UI calls it: `AppShell` renders the top bar, navigation,
base summary, and placeholders, and the provider exposes `replaceData` and
`resetToSeed`. The legacy dashboard opens a modal from an "Importar planilhas"
header button, reads files with `FileReader`, applies parsed data only after
validation, shows a toast with the warning count, and updates the base banner.

Constraints:

- `src/core/` is pure TypeScript; `src/core/import` cannot be imported by
  containers or components. UI reaches it through `src/state`, which is allowed
  to import core.
- `src/components/` may import only components, types, and `core/format`;
  `src/containers/` may import containers, blocks, components, hooks, state,
  types, and `core/format`.
- `AppDataProvider` is the single writer. `replaceData(data)` already derives
  `activeMonths` and persists only after hydration.
- `ImportWorkbooksResult` is `{ ok: true, data: ImportedData, warnings } | { ok:
  false, errors }`; `ImportedData` carries `budgetActualGroups` and `activeMonths`
  that are not part of `AppData`.
- The app is a static export; the server render has no browser storage. File
  reading and focus management are client-only.
- Test tooling is Vitest in a Node environment (no jsdom, no
  `@testing-library/react`); component tests use `renderToStaticMarkup`, so
  interaction logic must live in testable pure helpers.
- No real workbooks, private fixtures, or real file contents are committed; the
  panel processes files in memory.

## Goals / Non-Goals

**Goals:**

- Add a header import trigger and a pt-BR import dialog (multi-file picker,
  selected-file list, Cancelar/Processar, busy state).
- Invoke the existing import engine from a state-level wrapper, map the result to
  `AppData`, and apply it through `replaceData` only on success.
- Preserve the all-or-nothing rule: errors keep the current data; warnings never
  block.
- Show errors in the dialog and a success/warning toast, with accessible focus
  handling and live-region feedback.
- Keep the import engine out of containers/components and keep one persistence
  writer.

**Non-Goals:**

- Page content, charts, and calculations for screens 6–12.
- Any HTML export ("Baixar HTML revisado"), reset/demo controls, or data editing.
- Parser or domain changes, new dependencies, drag-and-drop, progress bars, or a
  server upload path.
- Per-file mapping UI or creditor-alias editing.

## Decisions

### 1. `TopBar` gains an `actions` slot; `AppShell` mounts an `ImportPanel` container

Extend the presentational `TopBar` with an optional `actions?: ReactNode` slot
rendered in a right-aligned header-actions area. `AppShell` passes
`<ImportPanel />`. `ImportPanel` is a client container that owns the trigger
button, dialog open/close state, selected files, busy state, feedback, and toast.
A new presentational `ImportDialog` component (`src/components/import-dialog/`)
renders the modal, file input, selected list, errors, and actions from props.

Rationale: the trigger belongs in the header for legacy parity, but the header
stays presentational; all stateful behavior stays in a container. Later changes
can add other header actions without touching the shell.

Alternatives: put the trigger inside `AppShell` directly (mixes dialog state into
the shell); add the dialog to every page (duplication).

### 2. File reading happens in the container; parsing happens in state

On "Processar arquivos", `ImportPanel` converts each selected `File` with
`await file.arrayBuffer()` into `{ name, data: Uint8Array }` (`WorkbookInput`).
It then calls a state-level `importAppData(inputs, options)` and applies the
result. Reading and `File` APIs stay in the client container; no core or state
module touches browser globals.

Rationale: `File`/`arrayBuffer` are browser APIs, and the boundary policy keeps
them out of `src/state` and `src/core`. The core engine already accepts
`ArrayBuffer | Uint8Array` and enforces size/sheet/cell limits.

Alternatives: read files in the provider (provider is about persisted app data,
not transient files); use `FileReader` (works but `arrayBuffer` is simpler and
promise-based).

### 3. `src/state/app-data/import.ts` wraps the engine and maps to `AppData`

Add a pure state module exporting:

```ts
type ImportAppDataResult =
  | { ok: true; data: AppData; activeMonths: MonthName[]; warnings: ImportDiagnostic[] }
  | { ok: false; errors: ImportDiagnostic[] };

function importAppData(inputs: readonly WorkbookInput[], options: ImportOptions): ImportAppDataResult
```

It calls `importWorkbooks`, and on success explicitly picks the `AppData` fields
(`revenue`, `delinquency`, `expenseGroups`, `budgetGroups`, `indicators`,
`dataQuality`, optional `debtProjection`) and parses them with `appDataSchema`.
Import-only fields (`budgetActualGroups`, engine `activeMonths`) are excluded
from persistence but `activeMonths` is returned for the success message. A
contract failure returns a generic pt-BR error instead of applying.

Rationale: state may import core, so this is the correct place to bridge the
engine result to the persistence contract. Explicit field selection documents
the boundary between import metadata and `AppData`.

Alternatives: let the container import core (boundary violation); apply
`ImportedData` directly and rely on schema stripping (implicit and easy to
break).

### 4. Inject local time and let the engine derive the cutoff

`ImportPanel` builds `ImportOptions` with `now = new Date().toISOString()` and a
local `YYYY-MM-DD` `today` from the same `Date`, then leaves `cutoff` unset so
the engine keeps deriving it from `YYYYMMDD` filename matches, matching the
legacy behavior. A small pure helper computes the local ISO date so it is
testable under the fixed `America/Sao_Paulo` test timezone.

Rationale: the engine schema requires a timestamp and accepts an optional
`today`; deriving the local date avoids the UTC/local off-by-one near midnight.

Alternatives: pass only `now` and let the engine slice UTC (differs from legacy);
read the clock inside core (forbidden and untestable).

### 5. The provider stays the only writer; success is a `replaceData` dispatch

On `{ ok: true }` the container calls `replaceData(result.data)` from
`useAppActions`; the reducer derives `activeMonths` and the existing persist
effect writes the v12 envelope. The import panel never touches `localStorage`.
On `{ ok: false }` the container stores the error list, keeps the dialog open,
and dispatches nothing. An `importing` flag blocks duplicate submissions.

Rationale: reuses change 4's hydration gate and single-writer guarantee; no new
provider action or persistence path is introduced.

Alternatives: add an `importData` provider action (duplicates `replaceData`);
persist from the container (second writer).

### 6. Feedback is a dialog error list plus a polite toast

Errors render in the dialog inside an `aria-live="polite"` summary and the dialog
stays open. Success closes the dialog, clears the file selection, and shows a
fixed `role="status"` toast (auto-dismiss after ~4.2s to mirror the legacy toast)
with the warning count and last active month. The existing `BaseSummary` then
reflects the new `dataQuality`. Message text comes from pure helpers in the
container so it can be unit-tested without rendering interactions.

Rationale: matches the legacy split (in-dialog validation vs. global toast) and
keeps a single accessible announcement point.

Alternatives: keep the dialog open on success (extra click); rely only on the
base summary (no explicit success confirmation).

### 7. Dialog is a conditional overlay, not the native `<dialog>` element

Render the modal conditionally as a fixed overlay with `role="dialog"`,
`aria-modal="true"`, and `aria-labelledby` pointing at the title. On open, focus
the file input (or the dialog container); register a document `keydown` listener
for Escape; on close, return focus to the trigger via a ref. Disable Processar
and Cancelar while busy and expose `aria-busy`.

Rationale: native `<dialog>.showModal()` is harder to exercise in the Node test
environment and with static export; a controlled overlay keeps the markup
testable via `renderToStaticMarkup` and the behavior explicit.

Alternatives: native `<dialog>` (better built-in focus trapping, but adds
imperative DOM calls and jsdom gaps); focus trap library (new dependency,
unnecessary for two controls).

### 8. Load the import wrapper lazily and keep it out of the state barrel

The container loads `@/state/app-data/import` with a dynamic `import()` inside the
Processar handler instead of importing it at module scope, and the wrapper is not
added to `src/state/index.ts`. The SheetJS-backed engine therefore code-splits
out of the initial shell payload and loads only when the first import runs. The
rest of the state API keeps its explicit barrel; type-only imports are erased.

Rationale: keeps the initial client payload lean while preserving layer
boundaries; the import path is only reachable from the import container.

Alternatives: static import from the deep path (simple, but eager `xlsx`
inclusion in the shell graph); export from the state barrel (same eager
inclusion plus a wider surface).

## Risks / Trade-offs

- [Initial bundle grows because of SheetJS] → Keep the wrapper out of the state
  barrel so `xlsx` loads only with the import container; revisit code-splitting
  in hardening if needed.
- [Large workbooks exhaust memory during `arrayBuffer`] → The core enforces a
  50 MB per-workbook cap and cell/sheet limits; catch read errors and show a
  pt-BR message without applying data.
- [Focus management regressions] → Use an explicit trigger ref and a mount-scoped
  Escape listener; add a manual keyboard check to the review checklist since no
  jsdom runner exists.
- [Real file names leak into logs or commits] → Never `console.log` file names or
  bytes; only the legacy `dataQuality.source` names are stored in the v12
  envelope, and no fixture or real workbook is committed.
- [Import mapping drifts from `AppData`] → Explicitly select fields and validate
  with `appDataSchema`; a spec proves `budgetActualGroups`/`activeMonths` are not
  persisted.
- [Double submission races] → The `importing` flag disables both actions and
  guards the handler before work starts.
- [Boundary regression from a direct core import] → Put the engine call in
  state; the existing boundaries lint in the review gate enforces it.

## Migration Plan

1. Add the state-level import wrapper with unit specs first.
2. Add the presentational `ImportDialog` and feedback helpers with specs.
3. Add the `ImportPanel` container and the `TopBar` actions slot; mount it in
   `AppShell`.
4. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then
   `/opsx-review`.
5. Rollback: remove the `ImportPanel` mount and the `TopBar` actions slot; the
   import wrapper and dialog are additive and no persisted shape changes.

## Open Questions

- None blocking. Exact toast wording can be refined during implementation without
  changing the spec-level behavior.
