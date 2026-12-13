import type { ChangeEvent } from "react";

export type IndicatorRangeValue = 8 | 12 | 24 | 52;

export interface IndicatorOption {
  id: string;
  name: string;
}

export interface IndicatorFiltersProps {
  indicatorId: string | null;
  range: IndicatorRangeValue;
  indicatorOptions: readonly IndicatorOption[];
  onIndicatorChange: (id: string) => void;
  onRangeChange: (range: IndicatorRangeValue) => void;
}

const RANGE_OPTIONS: readonly { value: IndicatorRangeValue; label: string }[] = [
  { value: 8, label: "Últimas 8 semanas" },
  { value: 12, label: "Últimas 12 semanas" },
  { value: 24, label: "Últimas 24 semanas" },
  { value: 52, label: "Últimas 52 semanas" },
];

const selectClassName =
  "min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900";

function valueOf(event: ChangeEvent<HTMLSelectElement>): string {
  return event.target.value;
}

export function IndicatorFilters({
  indicatorId,
  range,
  indicatorOptions,
  onIndicatorChange,
  onRangeChange,
}: IndicatorFiltersProps) {
  const selectedIndicator =
    indicatorId && indicatorOptions.some((option) => option.id === indicatorId)
      ? indicatorId
      : (indicatorOptions[0]?.id ?? "");

  return (
    <section
      aria-label="Filtros dos indicadores"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 className="sr-only">Filtros</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Indicador no gráfico
          <select
            className={selectClassName}
            value={selectedIndicator}
            onChange={(event) => onIndicatorChange(valueOf(event))}
          >
            {indicatorOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Janela semanal
          <select
            className={selectClassName}
            value={range}
            onChange={(event) => onRangeChange(Number(valueOf(event)) as IndicatorRangeValue)}
          >
            {RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
