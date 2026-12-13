import type { ChartCanvasProps } from "@/components/chart-canvas";

export interface ManagerialPressureChartParams {
  labels: readonly string[];
  investment: readonly (number | null)[];
  debt: readonly (number | null)[];
}

export function managerialPressureChart(params: ManagerialPressureChartParams): ChartCanvasProps {
  return {
    ariaLabel: "Pressões sobre o faturamento — investimentos e empréstimos por mês",
    labels: params.labels,
    series: [
      {
        label: "Pressão dos investimentos",
        kind: "line",
        data: params.investment,
        color: "#3559a8",
        axis: "rate",
      },
      {
        label: "Pressão sobre empréstimos",
        kind: "line",
        data: params.debt,
        color: "#ff1744",
        axis: "rate",
      },
    ],
    axes: [{ id: "rate", format: "percent", position: "left" }],
    summary: "Pressão dos investimentos e dos pagamentos de empréstimos sobre o faturamento.",
  };
}
