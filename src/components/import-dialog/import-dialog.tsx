"use client";

import { useEffect, useRef } from "react";
import type { ChangeEvent } from "react";

const NO_FILES_SELECTED = "Nenhum arquivo selecionado.";

export interface ImportDialogProps {
  open: boolean;
  title: string;
  description: string;
  files: readonly string[];
  busy: boolean;
  errors: readonly string[];
  notice: string | null;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onCancel: () => void;
  onProcess: () => void;
}

export function ImportDialog({
  open,
  title,
  description,
  files,
  busy,
  errors,
  notice,
  onFileChange,
  onCancel,
  onProcess,
}: ImportDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-dialog-title"
        aria-describedby="import-dialog-description"
        aria-busy={busy}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="import-dialog-title" className="text-lg font-semibold text-slate-900">
          {title}
        </h2>
        <p id="import-dialog-description" className="mt-2 text-sm leading-6 text-slate-600">
          {description}
        </p>

        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
          <label
            htmlFor="import-file-input"
            className="block text-sm font-semibold text-slate-700"
          >
            Selecionar planilhas
          </label>
          <input
            ref={inputRef}
            id="import-file-input"
            type="file"
            accept=".xlsx,.xls"
            multiple
            disabled={busy}
            onChange={onFileChange}
            className="mt-2 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
          />
          {files.length ? (
            <ul aria-label="Planilhas selecionadas" className="mt-3 space-y-1 text-sm text-slate-700">
              {files.map((name, index) => (
                <li key={`${name}-${index}`}>{name}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">{NO_FILES_SELECTED}</p>
          )}
        </div>

        {notice ? (
          <p role="status" className="mt-3 text-sm font-semibold text-amber-700">
            {notice}
          </p>
        ) : null}

        {errors.length ? (
          <div aria-live="polite" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
            <p className="text-sm font-semibold text-red-800">
              Não foi possível importar a planilha:
            </p>
            <ul aria-label="Erros de importação" className="mt-1 list-disc space-y-1 pl-5 text-sm text-red-700">
              {errors.map((message, index) => (
                <li key={`${message}-${index}`}>{message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onProcess}
            disabled={busy}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Processando..." : "Processar arquivos"}
          </button>
        </div>
      </div>
    </div>
  );
}
