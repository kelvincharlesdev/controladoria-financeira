import { ChartCanvas } from "@/components/chart-canvas";
import type { ChartCanvasProps } from "@/components/chart-canvas";

import { expenseTrendChart } from "./chart-models";

export interface ExpenseTrendProps {
  chart?: ChartCanvasProps;
  labels?: readonly string[];
  actual?: readonly number[];
  moving?: readonly number[];
}

export function ExpenseTrend({ chart, labels = [], actual = [], moving = [] }: ExpenseTrendProps) {
  const config = chart ?? expenseTrendChart(labels, actual, moving);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Evolução das despesas</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Total mensal e média móvel dos últimos três meses.
      </p>
      <div className="mt-4">
        <ChartCanvas {...config} />
      </div>
    </section>
  );
}
