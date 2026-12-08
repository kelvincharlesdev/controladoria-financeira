import { formatNumber } from "@/core/format";

export type HomeIndicatorStatusKey = "good" | "warning" | "critical";

export interface HomeIndicatorItem {
  id: string;
  name: string;
  normalized: number;
  status: { key: HomeIndicatorStatusKey; label: string };
}

export interface HomeIndicatorsProps {
  indicators: readonly HomeIndicatorItem[];
  onViewAll?: () => void;
}

const STATUS_CLASSES: Record<HomeIndicatorStatusKey, string> = {
  good: "text-emerald-700",
  warning: "text-amber-700",
  critical: "text-red-700",
};

export function HomeIndicators({ indicators, onViewAll }: HomeIndicatorsProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Indicadores Financeiros</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">Última informação disponível</p>
        </div>
        {onViewAll ? (
          <button
            type="button"
            onClick={onViewAll}
            className="whitespace-nowrap text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            Ver todos ↗
          </button>
        ) : null}
      </div>
      {indicators.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Sem indicadores disponíveis.</p>
      ) : (
        <ul className="mt-2">
          {indicators.map((indicator) => {
            const isSolvency = indicator.id === "solvency";
            const value = isSolvency
              ? `${formatNumber(indicator.normalized)}%`
              : `${formatNumber(indicator.normalized)}x`;

            return (
              <li
                key={indicator.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2 last:border-b-0"
              >
                <span className="text-sm text-slate-700">{indicator.name}</span>
                <span className="flex items-center gap-3">
                  <strong
                    className="text-sm font-semibold text-slate-900"
                    title="Última atualização disponível"
                  >
                    {value}
                  </strong>
                  <span className={`text-xs font-semibold ${STATUS_CLASSES[indicator.status.key]}`}>
                    {indicator.status.label}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
