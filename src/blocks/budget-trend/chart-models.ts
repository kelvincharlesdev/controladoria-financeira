import type { ChartCanvasProps } from "@/components/chart-canvas";

export function budgetTrendChart(
  labels: readonly string[],
  actual: readonly number[],
  budget: readonly number[],
): ChartCanvasProps {
  return {
    ariaLabel: "Orçamento x realizado — valor mensal planejado e despesa realizada",
    labels,
    series: [
      {
        label: "Orçamento",
        kind: "bar",
        data: budget,
        color: "#2878bd",
        colors: labels.map(() => "rgba(40, 120, 189, 0.12)"),
        axis: "value",
        maxBarThickness: 48,
      },
      {
        label: "Realizado",
        kind: "bar",
        data: actual,
        color: "#0f8f9d",
        axis: "value",
        maxBarThickness: 48,
      },
    ],
    axes: [{ id: "value", format: "compact", position: "left" }],
    summary: "Valor orçado e despesa realizada por mês no período selecionado.",
  };
}
