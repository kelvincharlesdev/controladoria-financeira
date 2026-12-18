"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import { ImportDialog } from "@/components/import-dialog";
import { Toast } from "@/components/toast";
import { useAppActions, useDialogFocus } from "@/hooks";
import type { WorkbookInput } from "@/types";

import { MAX_IMPORT_FILE_BYTES, MAX_IMPORT_FILES, fileSelectionIssue } from "./files";
import {
  EMPTY_SELECTION_MESSAGE,
  FILE_TOO_LARGE_MESSAGE,
  IMPORT_DIALOG_DESCRIPTION,
  IMPORT_DIALOG_TITLE,
  INVALID_EXTENSION_MESSAGE,
  READ_ERROR_MESSAGE,
  TOO_MANY_FILES_MESSAGE,
  UNEXPECTED_ERROR_MESSAGE,
  buildSuccessMessage,
} from "./messages";

async function readWorkbooks(files: readonly File[]): Promise<WorkbookInput[]> {
  if (files.length > MAX_IMPORT_FILES || files.some((file) => file.size > MAX_IMPORT_FILE_BYTES)) {
    throw new Error("Selection exceeds import limits.");
  }

  return Promise.all(
    files.map(async (file) => ({
      name: file.name,
      data: new Uint8Array(await file.arrayBuffer()),
    })),
  );
}

function selectionMessage(issue: ReturnType<typeof fileSelectionIssue>): string | null {
  if (issue === "invalid-extension") return INVALID_EXTENSION_MESSAGE;
  if (issue === "too-many") return TOO_MANY_FILES_MESSAGE;
  if (issue === "too-large") return FILE_TOO_LARGE_MESSAGE;
  return null;
}

export interface ImportPanelProps {
  variant?: "header" | "primary";
  onImportSuccess?: (message: string) => void;
}

const TRIGGER_CLASS = {
  header:
    "rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200",
  primary:
    "rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700",
} as const;

export function ImportPanel({ variant = "header", onImportSuccess }: ImportPanelProps = {}) {
  const { replaceData } = useAppActions();
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const closeDialog = useCallback(() => {
    setOpen(false);
    setNotice(null);
  }, []);

  useDialogFocus({
    open,
    onClose: closeDialog,
    dialogRef,
    returnFocusRef: triggerRef,
    closeOnEscape: !busy,
  });

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function handleOpen() {
    setFiles([]);
    setErrors([]);
    setNotice(null);
    setOpen(true);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files ? Array.from(event.target.files) : [];
    const message = selectionMessage(fileSelectionIssue(selected));

    if (message) {
      event.target.value = "";
      setFiles([]);
      setErrors([]);
      setNotice(message);
      return;
    }

    setFiles(selected);
    setErrors([]);
    setNotice(null);
  }

  async function handleProcess() {
    if (busy) return;

    if (!files.length) {
      setNotice(EMPTY_SELECTION_MESSAGE);
      return;
    }

    setBusy(true);
    setErrors([]);
    setNotice(null);

    let inputs: WorkbookInput[];

    try {
      inputs = await readWorkbooks(files);
    } catch {
      setErrors([READ_ERROR_MESSAGE]);
      setBusy(false);
      return;
    }

    try {
      const { buildImportOptions, importAppData } = await import("@/state/app-data/import");
      const result = importAppData(inputs, buildImportOptions());

      if (!result.ok) {
        setErrors(result.errors.map((error) => error.message));
        return;
      }

      replaceData(result.data);
      setFiles([]);
      closeDialog();
      const message = buildSuccessMessage(
        result.warnings.length,
        result.activeMonths.at(-1) ?? "Janeiro",
      );

      if (onImportSuccess) onImportSuccess(message);
      else setToast(message);
    } catch {
      setErrors([UNEXPECTED_ERROR_MESSAGE]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        data-import-variant={variant}
        className={TRIGGER_CLASS[variant]}
      >
        Importar planilhas
      </button>
      <ImportDialog
        open={open}
        title={IMPORT_DIALOG_TITLE}
        description={IMPORT_DIALOG_DESCRIPTION}
        files={files.map((file) => file.name)}
        busy={busy}
        errors={errors}
        notice={notice}
        dialogRef={dialogRef}
        onFileChange={handleFileChange}
        onCancel={closeDialog}
        onProcess={handleProcess}
      />
      {onImportSuccess ? null : <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
