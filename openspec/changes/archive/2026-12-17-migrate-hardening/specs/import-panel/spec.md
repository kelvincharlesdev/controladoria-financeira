## ADDED Requirements

### Requirement: Dialog focus containment and scroll lock

While the import dialog is open, keyboard focus SHALL remain contained within the dialog: Tab from the last focusable control SHALL move to the first, and Shift+Tab from the first SHALL move to the last. Escape SHALL continue to close the dialog unless processing is in progress. The dialog SHALL lock background scrolling while open and restore the previous scroll behavior when it closes. Closing SHALL return focus to the "Importar planilhas" trigger.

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
- **WHEN** the dialog closes after cancel, success, or Escape
- **THEN** focus returns to the "Importar planilhas" trigger

### Requirement: Persistent feedback live regions

The import dialog SHALL keep a polite live region mounted for its whole open lifetime so notices and errors are announced reliably. The post-import toast SHALL render its live region even when no message is present and SHALL only insert the message content into that existing region. Feedback SHALL NOT be announced twice.

#### Scenario: Notice is announced from a mounted region
- **WHEN** an empty selection or invalid extension notice appears
- **THEN** the message is inserted into an already-mounted polite live region

#### Scenario: Errors are announced from a mounted region
- **WHEN** the import engine returns errors
- **THEN** the messages are inserted into an already-mounted polite live region

#### Scenario: Toast uses a mounted status region
- **WHEN** a success message is shown and later dismissed
- **THEN** the polite status region exists before the message is inserted
- **AND** clearing the message does not require removing the live region
