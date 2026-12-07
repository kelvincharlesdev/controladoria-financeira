## Why

Changes 1–4 delivered the pure import engine (`importWorkbooks`) and the app shell, but nothing in the app calls the engine yet: the user still sees a placeholder page and cannot load a monthly workbook. Every page in changes 6–12 needs a real import path, and the app must keep the legacy all-or-nothing contract (apply only on success) before those pages can rely on imported data.

## What Changes

- Add an "Importar planilhas" header action and a pt-BR import dialog with a multi-file picker (`.xlsx`/`.xls`), a selected-file list, Cancelar/Processar actions, a busy state, and accessible focus handling.
- Read the selected files into `WorkbookInput[]` (file name + bytes) and call the existing `importWorkbooks` with an injected `now`/`today`; map the successful `ImportedData` to `AppData` and apply it through the provider's `replaceData`.
- Keep the legacy all-or-nothing rule: any parse or validation error shows a pt-BR error list and leaves the current data untouched; warnings alone never block a valid import.
- Show import feedback: errors inside the dialog, a success/warning summary after applying, and the existing base summary refreshing from the new `dataQuality`.
- Add a pure state-level import wrapper so containers never import the core import engine directly (boundary policy).
- Do not reintroduce "Baixar HTML revisado" or any HTML export, and do not add a reset control (not present in the legacy header).

## Capabilities

### New Capabilities

- `import-panel`: header import trigger, file-selection dialog, state-level import application, all-or-nothing error/warning handling, and accessible pt-BR feedback.

### Modified Capabilities

<!-- None. Import orchestration and shell requirements are consumed unchanged. -->

## Impact

- New code: `src/containers/import-panel/` (trigger, dialog state, feedback), `src/components/import-dialog/` (presentational modal, file list, feedback), `src/state/app-data/import.ts` (pure wrapper around `importWorkbooks` plus `ImportedData → AppData` mapping), each with colocated `*.spec.ts(x)`.
- Modified: `src/components/top-bar/` gains an optional header-actions slot; `src/containers/app-shell/` mounts the import container in the header. `src/state/` and `src/hooks/` may expose the import action.
- Unchanged: parsers, domain calculations, persistence envelope, seed, dependencies, business thresholds, and page content (changes 6–12). No new npm packages.
- Privacy: selected files are processed in memory only; no workbook bytes, contents, or real file names are committed, logged, or sent over the network. Only the existing v12 envelope is written.
