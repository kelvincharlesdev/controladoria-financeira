import type { ChartCanvasProps } from "@/components/chart-canvas";
import { formatCurrencyDetailed } from "@/core/format";

export type DelinquencyConcentrationRisk = "good" | "warning" | "critical";

export interface DelinquencyConcentrationChartItem {
  name: string;
  returned: number;
  risk: DelinquencyConcentrationRisk;
}

export const DELINQUENCY_RISK_COLORS: Record<DelinquencyConcentrationRisk, string> = {
  critical: "#ff1744",
  warning: "#ffff8d",
  good: "#16856b",
};

export function delinquencyConcentrationChart(
  items: readonly DelinquencyConcentrationChartItem[],
): ChartCanvasProps {
  const top = items[0];

  return {
    ariaLabel: "Concentração de devoluções por credor",
    labels: items.map((item) => item.name),
    series: [
      {
        label: "Valor devolvido",
        kind: "bar",
        data: items.map((item) => item.returned),
        color: "#2878bd",
        colors: items.map((item) => DELINQUENCY_RISK_COLORS[item.risk]),
        maxBarThickness: 22,
      },
    ],
    indexAxis: "y",
    showLegend: false,
    summary: top
      ? `Maior impacto: ${top.name}, com valor devolvido de ${formatCurrencyDetailed(top.returned)}.`
      : "Sem credores no período.",
  };
}
