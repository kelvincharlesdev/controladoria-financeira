"use client";

import { useId, type ChangeEvent, type RefObject } from "react";

const NO_FILES_SELECTED = "Nenhum arquivo selecionado.";

export interface ImportDialogProps {
  open: boolean;
  title: string;
  description: string;
  files: readonly string[];
  busy: boolean;
  errors: readonly string[];
  notice: string | null;
  dialogRef?: RefObject<HTMLDivElement | null>;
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
  dialogRef,
  onFileChange,
  onCancel,
  onProcess,
}: ImportDialogProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const inputId = `${id}-file`;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={busy}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-semibold text-slate-900">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-sm leading-6 text-slate-600">
          {description}
        </p>

        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
          <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700">
            Selecionar planilhas
          </label>
          <input
            id={inputId}
            type="file"
            accept=".xlsx,.xls"
            multiple
            disabled={busy}
            onChange={onFileChange}
            className="mt-2 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
          />
          {files.length ? (
            <ul
              aria-label="Planilhas selecionadas"
              className="mt-3 space-y-1 text-sm text-slate-700"
            >
              {files.map((name, index) => (
                <li key={`${name}-${index}`}>{name}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">{NO_FILES_SELECTED}</p>
          )}
        </div>

        <div aria-live="polite" aria-atomic="true" className="mt-3">
          {notice ? <p className="text-sm font-semibold text-amber-700">{notice}</p> : null}

          {errors.length ? (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-semibold text-red-800">
                Não foi possível importar a planilha:
              </p>
              <ul
                aria-label="Erros de importação"
                className="mt-1 list-disc space-y-1 pl-5 text-sm text-red-700"
              >
                {errors.map((message, index) => (
                  <li key={`${message}-${index}`}>{message}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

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
