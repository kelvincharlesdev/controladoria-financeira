import type { ChangeEvent } from "react";

export type ManagerialKpiTone = "blue" | "indigo" | "green" | "yellow" | "red";

export interface ManagerialKpiCard {
  label: string;
  value: string;
  note: string;
  tone: ManagerialKpiTone;
}

export interface ManagerialMonthOption {
  index: number;
  month: string;
}

export interface ManagerialKpisProps {
  monthOptions: readonly ManagerialMonthOption[];
  selectedMonth: number | null;
  kpis: readonly ManagerialKpiCard[];
  emptyLabel: string | null;
  onMonthChange: (index: number) => void;
}

const ACCENTS: Record<ManagerialKpiTone, string> = {
  blue: "#2878bd",
  indigo: "#3559a8",
  green: "#16856b",
  yellow: "#ffff8d",
  red: "#ff1744",
};

function valueOf(event: ChangeEvent<HTMLSelectElement>): string {
  return event.target.value;
}

export function ManagerialKpis({
  monthOptions,
  selectedMonth,
  kpis,
  emptyLabel,
  onMonthChange,
}: ManagerialKpisProps) {
  const selected =
    selectedMonth !== null && monthOptions.some((option) => option.index === selectedMonth)
      ? selectedMonth
      : (monthOptions[0]?.index ?? "");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Indicadores gerenciais</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Comparativo mensal automático. Selecione um mês para confrontá-lo com o mês
            imediatamente anterior.
          </p>
        </div>
        {monthOptions.length ? (
          <label className="flex min-w-[210px] flex-col gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Mês analisado
            <select
              className="min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
              value={selected}
              onChange={(event) => onMonthChange(Number(valueOf(event)))}
            >
              {monthOptions.map((option) => (
                <option key={option.index} value={option.index}>
                  {option.month}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {emptyLabel ? (
        <p className="mt-4 text-sm text-slate-500">{emptyLabel}</p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {kpis.map((card) => (
            <article
              key={card.label}
              className="min-w-0 rounded-2xl border border-slate-200 border-t-4 bg-white p-5 shadow-sm"
              style={{ borderTopColor: ACCENTS[card.tone] }}
            >
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                {card.label}
              </span>
              <span className="mt-2 block break-words text-2xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </span>
              <span className="mt-1 block whitespace-pre-line break-words text-xs leading-5 text-slate-500">
                {card.note}
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
