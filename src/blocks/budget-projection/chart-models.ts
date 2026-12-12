import type { ChartCanvasProps } from "@/components/chart-canvas";

export interface BudgetCurveChartInput {
  labels: readonly string[];
  expected: readonly (number | null)[];
  actual: readonly (number | null)[];
  projected: readonly (number | null)[];
}

export function budgetCurveChart({
  labels,
  expected,
  actual,
  projected,
}: BudgetCurveChartInput): ChartCanvasProps {
  return {
    ariaLabel: "Projeção linear do mês — curva esperada, realizado acumulado e tendência",
    labels,
    series: [
      {
        label: "Curva esperada do orçamento",
        kind: "line",
        data: expected,
        color: "#2878bd",
        axis: "value",
      },
      {
        label: "Realizado acumulado até o corte",
        kind: "line",
        data: actual,
        color: "#0f8f9d",
        axis: "value",
      },
      {
        label: "Tendência projetada",
        kind: "line",
        data: projected,
        color: "#ff1744",
        axis: "value",
        dash: [7, 5],
      },
    ],
    axes: [{ id: "value", format: "compact", position: "left" }],
    summary: "Curvas diárias esperada, realizada e projetada do orçamento do mês.",
  };
}
