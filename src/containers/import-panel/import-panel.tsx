"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import { ImportDialog } from "@/components/import-dialog";
import { Toast } from "@/components/toast";
import { useAppActions } from "@/hooks";
import type { WorkbookInput } from "@/types";

import { hasSpreadsheetExtension } from "./files";
import {
  EMPTY_SELECTION_MESSAGE,
  IMPORT_DIALOG_DESCRIPTION,
  IMPORT_DIALOG_TITLE,
  INVALID_EXTENSION_MESSAGE,
  READ_ERROR_MESSAGE,
  UNEXPECTED_ERROR_MESSAGE,
  buildSuccessMessage,
} from "./messages";

async function readWorkbooks(files: readonly File[]): Promise<WorkbookInput[]> {
  return Promise.all(
    files.map(async (file) => ({
      name: file.name,
      data: new Uint8Array(await file.arrayBuffer()),
    })),
  );
}

export function ImportPanel() {
  const { replaceData } = useAppActions();
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const closeDialog = useCallback(() => {
    setOpen(false);
    setNotice(null);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) closeDialog();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, busy, closeDialog]);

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

    if (selected.some((file) => !hasSpreadsheetExtension(file.name))) {
      event.target.value = "";
      setFiles([]);
      setErrors([]);
      setNotice(INVALID_EXTENSION_MESSAGE);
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
      setToast(
        buildSuccessMessage(result.warnings.length, result.activeMonths.at(-1) ?? "Janeiro"),
      );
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
        className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200"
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
        onFileChange={handleFileChange}
        onCancel={closeDialog}
        onProcess={handleProcess}
      />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
