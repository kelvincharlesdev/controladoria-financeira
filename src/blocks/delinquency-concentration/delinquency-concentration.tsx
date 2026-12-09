import { ChartCanvas } from "@/components/chart-canvas";
import type { ChartCanvasProps } from "@/components/chart-canvas";

import {
  DELINQUENCY_RISK_COLORS,
  type DelinquencyConcentrationRisk,
} from "./chart-models";

export interface DelinquencyConcentrationProps {
  chart: ChartCanvasProps;
}

const LEGEND: readonly { risk: DelinquencyConcentrationRisk; label: string }[] = [
  { risk: "good", label: "Ideal ≤ 3%" },
  { risk: "warning", label: "Atenção > 3% até 5%" },
  { risk: "critical", label: "Crítico > 5%" },
];

export function DelinquencyConcentration({ chart }: DelinquencyConcentrationProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Concentração de devoluções</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Credores com maior impacto acumulado no período. O tamanho da barra representa o valor
        devolvido; a cor indica a taxa de devolução.
      </p>
      <div
        role="group"
        aria-label="Referência de cores da taxa de devolução"
        className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-slate-600"
      >
        {LEGEND.map((item) => (
          <span key={item.label} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: DELINQUENCY_RISK_COLORS[item.risk] }}
            />
            {item.label}
          </span>
        ))}
      </div>
      <div className="mt-4">
        <ChartCanvas {...chart} />
      </div>
    </section>
  );
}
