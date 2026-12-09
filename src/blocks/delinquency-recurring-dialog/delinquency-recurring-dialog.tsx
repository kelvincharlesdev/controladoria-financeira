"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { formatCurrency, formatPercent } from "@/core/format";

export type DelinquencyRecurringLevel = "good" | "warning" | "critical";

export interface DelinquencyRecurringSummaryView {
  count: number;
  returned: number;
  participation: number;
  averageRate: number;
}

export interface DelinquencyRecurringCreditorView {
  name: string;
  deposited: number;
  returned: number;
  rate: number;
  monthsWithReturns: number;
}

export interface DelinquencyRecurringMonthView {
  month: string;
  deposited: number;
  returned: number;
  rate: number;
}

export interface DelinquencyRecurringRowView {
  creditor: DelinquencyRecurringCreditorView;
  monthly: readonly DelinquencyRecurringMonthView[];
  share: number;
  trend: number;
  interpretation: DelinquencyRecurringLevel;
}

export interface DelinquencyRecurringDialogProps {
  open: boolean;
  firstMonth: string;
  lastMonth: string;
  summary: DelinquencyRecurringSummaryView;
  rows: readonly DelinquencyRecurringRowView[];
  selectedName: string | null;
  onSelect: (name: string) => void;
  onClose: () => void;
}

const RISK_LABELS: Record<DelinquencyRecurringLevel, string> = {
  good: "Controlado",
  warning: "Atenção",
  critical: "Crítico",
};

const RISK_CLASSES: Record<DelinquencyRecurringLevel, string> = {
  good: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  critical: "bg-red-100 text-red-800",
};

export function buildRecurringSummaryStats(summary: DelinquencyRecurringSummaryView) {
  return [
    { label: "Reincidentes", value: String(summary.count) },
    { label: "Valor devolvido", value: formatCurrency(summary.returned) },
    { label: "Participação", value: formatPercent(summary.participation) },
    { label: "Taxa média", value: formatPercent(summary.averageRate) },
  ];
}

export function recurringInterpretation(level: DelinquencyRecurringLevel): string {
  if (level === "critical") {
    return "Risco crítico: a taxa ponderada supera 5%. Recomenda-se revisão de limite, cobrança e condições de venda.";
  }
  if (level === "warning") {
    return "Risco de atenção: a recorrência exige acompanhamento próximo e avaliação do comportamento de pagamento.";
  }

  return "Recorrente, porém com taxa consolidada controlada. A reincidência deve continuar sendo monitorada.";
}

export function recurringTrendSentence(trend: number): string {
  if (trend > 0.1) {
    return `O valor devolvido aumentou ${formatPercent(trend)} entre a primeira e a última ocorrência.`;
  }
  if (trend < -0.1) {
    return `O valor devolvido caiu ${formatPercent(Math.abs(trend))} entre a primeira e a última ocorrência.`;
  }

  return "O valor devolvido permaneceu relativamente estável entre as ocorrências.";
}

function RecurringDetail({ row }: { row: DelinquencyRecurringRowView }) {
  const returnedMonths = row.monthly.filter((month) => month.returned > 0);

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{row.creditor.name}</h3>
          <p className="mt-1 text-sm text-slate-600">Análise individual no período selecionado.</p>
        </div>
        <span
          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${RISK_CLASSES[row.interpretation]}`}
        >
          {RISK_LABELS[row.interpretation]}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total depositado", formatCurrency(row.creditor.deposited)],
          ["Total devolvido", formatCurrency(row.creditor.returned)],
          ["Taxa de devolução", formatPercent(row.creditor.rate)],
          ["Participação no devolvido", formatPercent(row.share)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {label}
            </span>
            <strong className="mt-1 block text-sm text-slate-900">{value}</strong>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">
        Meses com devolução ({returnedMonths.length})
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {returnedMonths.map((month) => (
          <span
            key={month.month}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
          >
            {month.month} · {formatCurrency(month.returned)}
          </span>
        ))}
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-600">
        <strong className="font-semibold text-slate-800">Leitura gerencial:</strong>{" "}
        {recurringInterpretation(row.interpretation)} {recurringTrendSentence(row.trend)}
      </p>
    </div>
  );
}

function useDialogFocus(
  open: boolean,
  onClose: () => void,
  dialogRef: RefObject<HTMLDivElement | null>,
  closeRef: RefObject<HTMLButtonElement | null>,
) {
  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;

      const focusable = dialog.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, dialogRef, closeRef]);
}

export function DelinquencyRecurringDialog({
  open,
  firstMonth,
  lastMonth,
  summary,
  rows,
  selectedName,
  onSelect,
  onClose,
}: DelinquencyRecurringDialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useDialogFocus(open, onClose, dialogRef, closeRef);

  if (!open) return null;

  const selectedRow = rows.find((row) => row.creditor.name === selectedName) ?? null;
  const stats = buildRecurringSummaryStats(summary);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fechar credores reincidentes"
        onClick={onClose}
        className="absolute inset-0 border-0 bg-slate-950/60"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="recurring-dialog-title"
        aria-describedby="recurring-dialog-description"
        className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="recurring-dialog-title" className="text-lg font-semibold text-slate-900">
              Credores reincidentes
            </h2>
            <p id="recurring-dialog-description" className="mt-1 text-sm leading-6 text-slate-600">
              Período: {firstMonth} a {lastMonth}. Reincidente = devolução registrada em três ou
              mais meses do período.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Fechar
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-xl bg-slate-50 px-3 py-3">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {stat.label}
              </span>
              <strong className="mt-1 block text-base text-slate-900">{stat.value}</strong>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {rows.length ? (
            rows.map((row) => (
              <button
                key={row.creditor.name}
                type="button"
                aria-pressed={row.creditor.name === selectedName}
                onClick={() => onSelect(row.creditor.name)}
                className={`grid w-full grid-cols-2 items-center gap-3 rounded-xl border px-4 py-3 text-left transition sm:grid-cols-[1.4fr_1fr_1fr_0.6fr_0.8fr_auto] ${
                  row.creditor.name === selectedName
                    ? "border-slate-400 bg-slate-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span className="font-semibold text-slate-900">{row.creditor.name}</span>
                <span className="text-sm text-slate-700">
                  <span className="mr-1 text-[10px] font-semibold uppercase text-slate-400">
                    Devolvido
                  </span>
                  {formatCurrency(row.creditor.returned)}
                </span>
                <span className="text-sm text-slate-700">
                  <span className="mr-1 text-[10px] font-semibold uppercase text-slate-400">
                    Taxa
                  </span>
                  {formatPercent(row.creditor.rate)}
                </span>
                <span className="text-sm text-slate-700">
                  <span className="mr-1 text-[10px] font-semibold uppercase text-slate-400">
                    Meses
                  </span>
                  {row.creditor.monthsWithReturns}
                </span>
                <span className="text-sm text-slate-700">
                  <span className="mr-1 text-[10px] font-semibold uppercase text-slate-400">
                    Risco
                  </span>
                  {RISK_LABELS[row.interpretation]}
                </span>
                <span className="text-sm font-semibold text-slate-700">Analisar</span>
              </button>
            ))
          ) : (
            <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
              Nenhum credor reincidente encontrado com os filtros atuais.
            </div>
          )}
        </div>

        <div className="mt-4" aria-live="polite">
          {selectedRow ? (
            <RecurringDetail row={selectedRow} />
          ) : (
            <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
              Selecione um credor para visualizar a evolução mensal e a leitura gerencial.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
