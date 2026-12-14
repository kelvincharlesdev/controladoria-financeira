import type { ChartCanvasProps } from "@/components/chart-canvas";
import { ChartCanvas } from "@/components/chart-canvas";

export interface DebtProjectionChartsProps {
  line: ChartCanvasProps;
  institution: ChartCanvasProps;
}

export function DebtProjectionCharts({ line, institution }: DebtProjectionChartsProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Evolução do comprometimento mensal
        </h2>
        <div className="mt-4">
          <ChartCanvas {...line} />
        </div>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Total de parcelas projetadas por instituição
        </h2>
        <div className="mt-4">
          <ChartCanvas {...institution} />
        </div>
      </section>
    </div>
  );
}
