import type { ChartCanvasProps } from "@/components/chart-canvas";

export interface RevenueEquilibriumChartParams {
  labels: readonly string[];
  budget: readonly (number | null)[];
  actual: readonly (number | null)[];
  forecast: readonly (number | null)[];
  required: readonly (number | null)[];
}

export function revenueEquilibriumChart({
  labels,
  budget,
  actual,
  forecast,
  required,
}: RevenueEquilibriumChartParams): ChartCanvasProps {
  return {
    ariaLabel: "Projeção de faturamento — curvas diárias de meta, realizado, projeção e equilíbrio",
    labels,
    series: [
      {
        label: "Meta orçamentária",
        kind: "line",
        data: budget,
        color: "#2878bd",
        axis: "value",
      },
      {
        label: "Faturamento informado (interpolação)",
        kind: "line",
        data: actual,
        color: "#0f8f9d",
        axis: "value",
      },
      {
        label: "Projeção histórica + tendência",
        kind: "line",
        data: forecast,
        color: "#ff1744",
        axis: "value",
        dash: [7, 5],
      },
      {
        label: "Faturamento necessário ao equilíbrio",
        kind: "line",
        data: required,
        color: "#3559a8",
        axis: "value",
        dash: [3, 5],
      },
    ],
    axes: [{ id: "value", format: "compact", position: "left" }],
    summary: "Curvas diárias de meta orçamentária, realizado, projeção e equilíbrio.",
  };
}
