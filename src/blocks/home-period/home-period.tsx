import { MONTHS } from "@/types";

export interface HomePeriodProps {
  start: number;
  end: number;
  onStartChange: (monthIndex: number) => void;
  onEndChange: (monthIndex: number) => void;
}

const selectClassName =
  "min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900";

export function HomePeriod({ start, end, onStartChange, onEndChange }: HomePeriodProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Período de análise</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Selecione os meses que entrarão na visão executiva.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="flex flex-col justify-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Mês inicial
          <select
            className={selectClassName}
            value={start}
            onChange={(event) => onStartChange(Number(event.target.value))}
          >
            {MONTHS.map((month, index) => (
              <option key={month} value={index}>
                {month}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col justify-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Mês final
          <select
            className={selectClassName}
            value={end}
            onChange={(event) => onEndChange(Number(event.target.value))}
          >
            {MONTHS.map((month, index) => (
              <option key={month} value={index}>
                {month}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
