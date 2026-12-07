import { MONTHS } from "@/types";

export interface PricingPeriodProps {
  start: number;
  end: number;
  count: number;
  onStartChange: (monthIndex: number) => void;
  onEndChange: (monthIndex: number) => void;
}

const selectClassName =
  "min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900";

export function PricingPeriod({
  start,
  end,
  count,
  onStartChange,
  onEndChange,
}: PricingPeriodProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Período de análise</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Selecione os meses que entrarão no cálculo. A média mensal será calculada sobre a
        quantidade de meses selecionados.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto]">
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
        <div className="flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Meses no período
          </span>
          <strong className="text-2xl text-slate-900">{count}</strong>
        </div>
      </div>
    </section>
  );
}
