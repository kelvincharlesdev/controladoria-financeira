import { ChartCanvas } from "@/components/chart-canvas";
import type { ChartCanvasProps } from "@/components/chart-canvas";
import { formatPercent } from "@/core/format";

export type DelinquencyTrendLevel = "good" | "warning" | "critical";

export interface DelinquencyTrendState {
  change: number | null;
  level: DelinquencyTrendLevel;
}

export interface DelinquencyTrendProps {
  trend: DelinquencyTrendState;
  chart: ChartCanvasProps;
}

const PILL_CLASSES: Record<DelinquencyTrendLevel, string> = {
  good: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  critical: "bg-red-100 text-red-800",
};

export function delinquencyTrendLabel(trend: DelinquencyTrendState): string {
  if (trend.change === null) return "Sem comparação mensal válida";
  if (trend.change > 0.15) return `Deterioração de ${formatPercent(trend.change)}`;
  if (trend.change > 0) return `Alta de ${formatPercent(trend.change)}`;

  return `Melhora de ${formatPercent(Math.abs(trend.change))}`;
}

export function DelinquencyTrend({ trend, chart }: DelinquencyTrendProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Evolução mensal das devoluções</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Percentual devolvido e valor financeiro por mês.
          </p>
        </div>
        <span
          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${PILL_CLASSES[trend.level]}`}
        >
          {delinquencyTrendLabel(trend)}
        </span>
      </div>
      <div className="mt-4">
        <ChartCanvas {...chart} />
      </div>
    </section>
  );
}
