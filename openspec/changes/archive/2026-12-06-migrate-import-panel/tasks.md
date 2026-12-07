## 1. State import bridge

- [x] 1.1 Add `src/state/app-data/import.ts` exporting `importAppData(inputs, options)` that calls the core `importWorkbooks` and returns `{ ok: true, data, activeMonths, warnings }` or `{ ok: false, errors }`
- [x] 1.2 Map a successful `ImportedData` to `AppData` by explicitly selecting revenue, delinquency, expense groups, budget groups, indicators, data quality, and optional debt projection, validating with `appDataSchema`
- [x] 1.3 Add a pure local `YYYY-MM-DD` date helper for `ImportOptions.today` and confirm the container injects `now` while leaving `cutoff` unset
- [x] 1.4 Add a colocated spec proving success maps to `AppData`, excludes `budgetActualGroups` and engine `activeMonths`, and returns active months plus warnings
- [x] 1.5 Add a colocated spec proving a failed import returns errors with no data and that a contract failure does not apply partial data
- [x] 1.6 Confirm the module imports only `src/core` and `src/types`, uses no React or browser globals, and is intentionally not re-exported from `src/state/index.ts`

## 2. Feedback helpers

- [x] 2.1 Add pure pt-BR message helpers for the success toast (warning count and last active month), empty selection, unreadable files, unexpected failure, and the dialog title/description
- [x] 2.2 Add a colocated spec covering singular/plural warning counts and the empty-warning success wording

## 3. Presentational dialog and toast

- [x] 3.1 Add `src/components/import-dialog/` rendering a conditional modal with `role="dialog"`, `aria-modal="true"`, an accessible title, a multiple `.xlsx`/`.xls` file input, the selected-file list, a polite error summary, `aria-busy`, and pt-BR Cancelar/Processar controls disabled while busy
- [x] 3.2 Add a presentational toast component with `role="status"` and a visible/dismissible message
- [x] 3.3 Add explicit barrels for the new component folders
- [x] 3.4 Add a static-markup spec proving the title, accepted extensions, multiple selection, both actions, error list rendering, and busy disabling
- [x] 3.5 Confirm the components import only components, `src/types`, and `core/format`

## 4. Import panel container

- [x] 4.1 Add `src/containers/import-panel/` as a client component owning the header trigger, dialog open/close state, selected files, busy state, error list, and toast
- [x] 4.2 On Processar, reject an empty selection with a pt-BR prompt, otherwise read each file with `arrayBuffer()` into `WorkbookInput[]` and call `importAppData` with the injected time
- [x] 4.3 On success call `replaceData`, close the dialog, clear the selection, and show the success toast; on failure keep the dialog open with the error list and leave provider data unchanged
- [x] 4.4 Move focus into the dialog on open, close on Escape, restore focus to the trigger on close, and guard the handler with the busy flag to prevent duplicate submissions
- [x] 4.5 Add a spreadsheet-extension guard and a read-failure path that shows a pt-BR message without applying data
- [x] 4.6 Add an explicit container barrel and colocated specs for the message/guard helpers
- [x] 4.7 Confirm the container imports state/hooks/components only and never imports `src/core/import` or touches `localStorage`

## 5. Shell wiring

- [x] 5.1 Extend `src/components/top-bar/` with an optional right-aligned `actions` slot and update its index
- [x] 5.2 Mount `<ImportPanel />` in the `TopBar` actions slot from `src/containers/app-shell/`
- [x] 5.3 Confirm the header shows "Importar planilhas", shows no "Baixar HTML revisado", and adds no reset control
- [x] 5.4 Extend the app-shell spec to assert the import trigger is rendered, the export control is absent, and the existing placeholder/base-summary assertions still pass

## 6. Verification and review

- [x] 6.1 Run `pnpm typecheck` with zero errors
- [x] 6.2 Run `pnpm lint` with zero warnings and confirm containers/components do not import the core import engine
- [x] 6.3 Run `pnpm test` and confirm the new state, helper, dialog, and shell specs pass
- [x] 6.4 Run `pnpm build` and confirm the static export succeeds
- [x] 6.5 Manually verify trigger, file selection, success toast, error display, keep-previous-data on failure, Escape, and focus return
- [x] 6.6 Confirm `git status` shows no real workbook, private fixture, private capture, or legacy file staged
- [x] 6.7 Run `/opsx-review` and attach `review-quality.md` and `review-security.md` with no BLOCKER or HIGH findings
