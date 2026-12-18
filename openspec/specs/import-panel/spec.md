# import-panel Specification

## Purpose
TBD - created by syncing change migrate-import-panel. Update Purpose after archive.
## Requirements
### Requirement: Import trigger

The shell SHALL expose an "Importar planilhas" control in the header actions that opens the import dialog. It SHALL NOT expose "Baixar HTML revisado" or any HTML export control, and it SHALL NOT add a reset control that the legacy header does not have.

#### Scenario: Trigger opens the import dialog
- **WHEN** the user activates "Importar planilhas"
- **THEN** the import dialog SHALL open with its title and file picker visible

#### Scenario: No HTML export control
- **WHEN** the header actions are inspected
- **THEN** they SHALL contain the import trigger and SHALL NOT contain "Baixar HTML revisado"

#### Scenario: Trigger is keyboard operable
- **WHEN** the user reaches the header actions with the keyboard
- **THEN** the import trigger SHALL be focusable and SHALL open the dialog when activated

### Requirement: Onboarding import trigger
The shell's empty-state panel SHALL expose a primary "Importar planilhas" button that opens the same import dialog and upload flow as the header trigger. Activating either trigger SHALL use the same file selection limits, all-or-nothing application, focus management, feedback, and single provider write path. Cancelar SHALL leave the empty state unchanged.

#### Scenario: Onboarding trigger opens the import dialog
- **WHEN** the user activates the primary "Importar planilhas" action in the empty state
- **THEN** the import dialog SHALL open with its title, description, and file picker visible

#### Scenario: Cancel keeps the empty state
- **WHEN** the user opens the dialog from the empty state and activates "Cancelar"
- **THEN** the dialog SHALL close without changing application data
- **AND** the shell SHALL continue showing the empty onboarding state

#### Scenario: Successful import leaves onboarding
- **WHEN** the user processes valid workbooks from the onboarding trigger
- **THEN** the dialog SHALL close, the imported data SHALL replace the empty placeholder, and the active screen SHALL render
- **AND** the success message SHALL remain visible and announced in the shell's persistent status region
- **AND** focus SHALL move to the main content landmark

#### Scenario: Onboarding trigger is keyboard operable and restores focus
- **WHEN** the user opens the import dialog from the onboarding trigger and closes it with Cancelar or Escape
- **THEN** the trigger SHALL be focusable and SHALL receive focus back after the dialog closes

### Requirement: Import dialog and file selection

The dialog SHALL be a labelled modal with an accessible name, accept multiple `.xlsx`/`.xls` files, list the selected file names, and offer pt-BR "Cancelar" and "Processar arquivos" actions. Cancelar SHALL close the dialog without changing application data.

#### Scenario: Multiple selected files are listed
- **WHEN** the user selects two workbooks in the picker
- **THEN** the dialog SHALL list both file names before processing

#### Scenario: Cancel leaves data unchanged
- **WHEN** the user activates "Cancelar" after selecting files
- **THEN** the dialog SHALL close and the current application data SHALL be unchanged

#### Scenario: Empty selection is rejected
- **WHEN** the user activates "Processar arquivos" with no files selected
- **THEN** the dialog SHALL show a pt-BR prompt to select at least one spreadsheet and SHALL NOT invoke the import engine

#### Scenario: Only spreadsheet files are offered
- **WHEN** the file picker is inspected
- **THEN** it SHALL accept only `.xlsx` and `.xls` files and SHALL allow multiple selection

### Requirement: All-or-nothing application

On "Processar arquivos" the panel SHALL read the selected files into workbook inputs, invoke the import engine with an injected import time, and apply the result only when the result is successful. On success it SHALL map the imported payload to the `AppData` contract through the provider's single writer; on failure it SHALL keep the current data unchanged and SHALL NOT persist partial data. Warnings alone SHALL NOT block a successful import.

#### Scenario: Successful import replaces provider data
- **WHEN** every selected workbook parses, the merged data validates, and the provider receives the mapped payload
- **THEN** the active application data SHALL be replaced and the provider SHALL derive active months from the new data

#### Scenario: Failure keeps the previous data
- **WHEN** any workbook fails to parse or the merged data fails validation
- **THEN** the application data SHALL remain the previous data and no partial payload SHALL be applied

#### Scenario: Warnings do not block
- **WHEN** the import result is successful but carries warnings
- **THEN** the data SHALL be applied and the warnings SHALL be reported

#### Scenario: Mapped payload satisfies the data contract
- **WHEN** a successful import is converted to `AppData`
- **THEN** import-only fields such as `budgetActualGroups` and `activeMonths` SHALL NOT be persisted in application data

#### Scenario: Import time is injected
- **WHEN** the panel invokes the import engine
- **THEN** it SHALL supply the current time and date rather than letting the engine read a clock

### Requirement: Import feedback

On success the dialog SHALL close and the panel SHALL announce a pt-BR message that includes the last active month and the warning count, while the existing base summary SHALL reflect the new source, import time, and warning count. The post-import success message SHALL be owned by a persistent shell layer so it remains mounted and announced when a successful onboarding import unmounts the empty-state panel. On failure the dialog SHALL remain open, SHALL list every returned error in pt-BR, and SHALL keep the previous data. While processing, the panel SHALL indicate a busy state and SHALL prevent duplicate submissions.

#### Scenario: Success feedback reports warnings and last month
- **WHEN** an import succeeds with warnings
- **THEN** the user SHALL see a pt-BR success message naming the last active month and the warning count

#### Scenario: Onboarding success feedback survives the panel swap
- **WHEN** an import succeeds from the onboarding trigger
- **THEN** the shell's persistent status region SHALL show the success message after the empty-state panel unmounts

#### Scenario: Failure feedback lists errors
- **WHEN** an import fails
- **THEN** the dialog SHALL remain open and SHALL list every error message returned by the import engine

#### Scenario: Base summary updates
- **WHEN** an import succeeds
- **THEN** the base summary SHALL show the new source file names, formatted import time, and warning count

#### Scenario: Busy state prevents duplicates
- **WHEN** an import is in progress
- **THEN** the Processar and Cancelar controls SHALL be disabled until the result is handled

### Requirement: Accessible dialog behavior

The dialog SHALL move focus into the dialog when it opens, SHALL be dismissible with the Escape key, and SHALL return focus to the import trigger when it closes while the trigger remains mounted. When a successful onboarding import unmounts the trigger, closing the dialog SHALL move focus to the main content landmark instead. The dialog SHALL use `role="dialog"` with `aria-modal="true"` and an accessible title, and feedback messages SHALL be exposed through a polite live region.

#### Scenario: Focus enters and returns
- **WHEN** the dialog opens and later closes by cancel or Escape
- **THEN** focus SHALL move into the dialog on open and return to the import trigger on close

#### Scenario: Onboarding success moves focus to main content
- **WHEN** the dialog closes after a successful import from the onboarding trigger
- **THEN** focus SHALL move to the main content landmark instead of falling to the document body

#### Scenario: Escape cancels
- **WHEN** the dialog is open and the user presses Escape
- **THEN** the dialog SHALL close without applying data

#### Scenario: Feedback is announced
- **WHEN** a success or error message is rendered
- **THEN** it SHALL be placed in a live region so assistive technology announces it

### Requirement: In-memory processing and boundaries

The panel SHALL process selected files in memory only, SHALL NOT send workbook data over the network, SHALL NOT log workbook contents or real file names, and SHALL persist data only through the existing provider envelope. Containers SHALL invoke the import engine through `src/state` and SHALL NOT import `src/core/import` directly.

#### Scenario: No network transport
- **WHEN** an import runs
- **THEN** no workbook data SHALL be sent over the network

#### Scenario: Single writer persists
- **WHEN** an import succeeds
- **THEN** persistence SHALL occur only through the provider's existing v12 envelope

#### Scenario: Layer boundary holds
- **WHEN** the import panel and its components are linted
- **THEN** no container or component SHALL import `src/core/import` directly and no boundary violation SHALL be reported

### Requirement: Dialog focus containment and scroll lock

While the import dialog is open, keyboard focus SHALL remain contained within the dialog: Tab from the last focusable control SHALL move to the first, and Shift+Tab from the first SHALL move to the last. Escape SHALL continue to close the dialog unless processing is in progress. The dialog SHALL lock background scrolling while open and restore the previous scroll behavior when it closes. Closing SHALL return focus to the mounted "Importar planilhas" trigger; after a successful onboarding import unmounts that trigger, focus SHALL move to the main content landmark.

#### Scenario: Tab cycles inside the dialog
- **WHEN** the dialog is open and focus is on its last focusable control
- **THEN** pressing Tab moves focus to the first focusable control in the dialog
- **AND** focus does not reach the page behind the dialog

#### Scenario: Shift+Tab wraps backwards
- **WHEN** the dialog is open and focus is on its first focusable control
- **THEN** pressing Shift+Tab moves focus to the last focusable control in the dialog

#### Scenario: Background scrolling is locked and restored
- **WHEN** the dialog opens
- **THEN** the page behind it does not scroll
- **WHEN** the dialog closes
- **THEN** the previous page scrolling behavior is restored

#### Scenario: Closing returns focus to the trigger
- **WHEN** the dialog closes after cancel or Escape and the trigger remains mounted
- **THEN** focus returns to the "Importar planilhas" trigger

#### Scenario: Successful onboarding import focuses main content
- **WHEN** the dialog closes after a successful onboarding import and the trigger is unmounted
- **THEN** focus moves to the main content landmark

### Requirement: Persistent feedback live regions

The import dialog SHALL keep a polite live region mounted for its whole open lifetime so notices and errors are announced reliably. The post-import toast SHALL be owned by the shell's persistent layer and render its polite status region in both empty and populated states so a transition does not unmount it. The region SHALL only insert the message content into that existing region. Feedback SHALL NOT be announced twice.

#### Scenario: Notice is announced from a mounted region
- **WHEN** an empty selection or invalid extension notice appears
- **THEN** the message is inserted into an already-mounted polite live region

#### Scenario: Errors are announced from a mounted region
- **WHEN** the import engine returns errors
- **THEN** the messages are inserted into an already-mounted polite live region

#### Scenario: Toast uses a mounted status region
- **WHEN** a success message is shown and later dismissed, including across the empty-to-populated transition
- **THEN** the polite status region exists before the message is inserted and is not unmounted by the transition
- **AND** clearing the message does not require removing the live region
