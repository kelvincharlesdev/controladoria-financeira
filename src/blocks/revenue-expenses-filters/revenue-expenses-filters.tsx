import type { ChangeEvent } from "react";

export interface RevenueExpensesMonthOption {
  index: number;
  month: string;
}

export interface RevenueExpensesFiltersProps {
  start: number;
  end: number;
  monthOptions: readonly RevenueExpensesMonthOption[];
  dre: string;
  dreOptions: readonly string[];
  onStartChange: (monthIndex: number) => void;
  onEndChange: (monthIndex: number) => void;
  onDreChange: (dre: string) => void;
}

const selectClassName =
  "min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900";

function valueOf(event: ChangeEvent<HTMLSelectElement>): string {
  return event.target.value;
}

export function RevenueExpensesFilters({
  start,
  end,
  monthOptions,
  dre,
  dreOptions,
  onStartChange,
  onEndChange,
  onDreChange,
}: RevenueExpensesFiltersProps) {
  const selectedDre = dre === "all" || dreOptions.includes(dre) ? dre : "all";

  return (
    <section
      aria-label="Filtros de faturamento e despesas"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 className="sr-only">Filtros</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Período inicial
          <select
            className={selectClassName}
            value={start}
            onChange={(event) => onStartChange(Number(valueOf(event)))}
          >
            {monthOptions.map((option) => (
              <option key={option.month} value={option.index}>
                {option.month}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Período final
          <select
            className={selectClassName}
            value={end}
            onChange={(event) => onEndChange(Number(valueOf(event)))}
          >
            {monthOptions.map((option) => (
              <option key={option.month} value={option.index}>
                {option.month}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Grupo Omie
          <select
            className={selectClassName}
            value={selectedDre}
            onChange={(event) => onDreChange(valueOf(event))}
          >
            <option value="all">Todos os grupos</option>
            {dreOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
