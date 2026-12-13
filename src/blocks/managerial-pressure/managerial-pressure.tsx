import { ChartCanvas } from "@/components/chart-canvas";

import { managerialPressureChart, type ManagerialPressureChartParams } from "./chart-models";

export interface ManagerialPressureProps {
  chart: ManagerialPressureChartParams | null;
}

export function ManagerialPressure({ chart }: ManagerialPressureProps) {
  const hasData = chart !== null && chart.labels.length > 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Pressões sobre o faturamento</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Evolução mensal da pressão dos investimentos e dos pagamentos de empréstimos em relação ao
        faturamento.
      </p>
      {hasData && chart ? (
        <div className="mt-4">
          <ChartCanvas {...managerialPressureChart(chart)} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Sem base para análise.</p>
      )}
    </section>
  );
}
