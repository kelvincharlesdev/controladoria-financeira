import type { ChartCanvasProps } from "@/components/chart-canvas";

export interface RevenueExpenseComparisonChartParams {
  labels: readonly string[];
  revenue: readonly (number | null)[];
  expense: readonly number[];
  efficiency: readonly (number | null)[];
}

export function revenueExpenseComparisonChart({
  labels,
  revenue,
  expense,
  efficiency,
}: RevenueExpenseComparisonChartParams): ChartCanvasProps {
  return {
    ariaLabel: "Faturamento x Despesas — evolução mensal em reais e eficiência operacional",
    labels,
    series: [
      { label: "Faturamento", kind: "bar", data: revenue, color: "#2878bd", axis: "value" },
      { label: "Despesas", kind: "bar", data: expense, color: "#0f8f9d", axis: "value" },
      {
        label: "Eficiência operacional",
        kind: "line",
        data: efficiency.map((value) => (value === null ? null : value * 100)),
        color: "#3559a8",
        axis: "rate",
      },
    ],
    axes: [
      { id: "value", format: "compact", position: "left" },
      { id: "rate", format: "percent", position: "right" },
    ],
    summary: "Faturamento, despesas e eficiência operacional por mês no período selecionado.",
  };
}
