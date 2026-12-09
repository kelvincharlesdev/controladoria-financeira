import type { ChangeEvent } from "react";

export type DelinquencyRiskValue = "all" | "good" | "warning" | "critical";

export interface DelinquencyMonthOption {
  index: number;
  month: string;
}

export interface DelinquencyFiltersProps {
  start: number;
  end: number;
  monthOptions: readonly DelinquencyMonthOption[];
  creditor: string;
  creditorOptions: readonly string[];
  risk: DelinquencyRiskValue;
  onStartChange: (monthIndex: number) => void;
  onEndChange: (monthIndex: number) => void;
  onCreditorChange: (creditor: string) => void;
  onRiskChange: (risk: DelinquencyRiskValue) => void;
}

const RISK_OPTIONS: readonly { value: DelinquencyRiskValue; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "good", label: "Até 3%" },
  { value: "warning", label: "Acima de 3% até 5%" },
  { value: "critical", label: "Acima de 5%" },
];

const selectClassName =
  "min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900";

function valueOf(event: ChangeEvent<HTMLSelectElement>): string {
  return event.target.value;
}

export function DelinquencyFilters({
  start,
  end,
  monthOptions,
  creditor,
  creditorOptions,
  risk,
  onStartChange,
  onEndChange,
  onCreditorChange,
  onRiskChange,
}: DelinquencyFiltersProps) {
  const selectedCreditor =
    creditor === "all" || creditorOptions.includes(creditor) ? creditor : "all";

  return (
    <section
      aria-label="Filtros de inadimplência"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 className="sr-only">Filtros</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
          Credor
          <select
            className={selectClassName}
            value={selectedCreditor}
            onChange={(event) => onCreditorChange(valueOf(event))}
          >
            <option value="all">Todos os credores</option>
            {creditorOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Faixa de risco
          <select
            className={selectClassName}
            value={risk}
            onChange={(event) => onRiskChange(valueOf(event) as DelinquencyRiskValue)}
          >
            {RISK_OPTIONS.map((option) => (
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
