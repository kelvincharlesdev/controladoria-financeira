import { ChartCanvas } from "@/components/chart-canvas";

import { indicatorTrendChart } from "./chart-models";

export interface IndicatorTrendProps {
  trend: {
    name: string;
    dates: readonly string[];
    values: readonly number[];
    min: number | null;
    max: number | null;
  } | null;
}

export function IndicatorTrend({ trend }: IndicatorTrendProps) {
  const hasData = trend !== null && trend.values.length > 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Evolução semanal</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Medições reais da planilha e faixa gerencial do indicador selecionado.
      </p>
      {hasData && trend ? (
        <div className="mt-4">
          <ChartCanvas {...indicatorTrendChart(trend)} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Sem medições para o indicador selecionado.</p>
      )}
    </section>
  );
}
