import type { ChartCanvasProps } from "@/components/chart-canvas";

export function expenseTrendChart(
  labels: readonly string[],
  actual: readonly number[],
  moving: readonly number[],
): ChartCanvasProps {
  return {
    ariaLabel: "Evolução das despesas — total mensal e média móvel de três meses",
    labels,
    series: [
      {
        label: "Despesa realizada",
        kind: "bar",
        data: actual,
        color: "#2878bd",
        axis: "value",
        maxBarThickness: 48,
      },
      {
        label: "Média móvel 3 meses",
        kind: "line",
        data: moving,
        color: "#25a6c4",
        axis: "value",
      },
    ],
    axes: [{ id: "value", format: "compact", position: "left" }],
    summary: "Despesa realizada e média móvel de três meses no período selecionado.",
  };
}
