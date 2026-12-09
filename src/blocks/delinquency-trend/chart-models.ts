import type { ChartCanvasProps } from "@/components/chart-canvas";

export interface DelinquencyMonthlyChartPoint {
  month: string;
  returned: number | null;
  rate: number | null;
  hasData: boolean;
}

export function delinquencyMonthlyChart(
  points: readonly DelinquencyMonthlyChartPoint[],
): ChartCanvasProps {
  return {
    ariaLabel: "Cheques devolvidos — evolução mensal das devoluções",
    labels: points.map((point) => point.month),
    series: [
      {
        label: "Taxa de devolução",
        kind: "line",
        data: points.map((point) => (point.rate === null ? 0 : point.rate * 100)),
        color: "#3559a8",
        axis: "rate",
      },
      {
        label: "Valor devolvido",
        kind: "bar",
        data: points.map((point) => point.returned),
        color: "#2878bd",
        axis: "value",
        maxBarThickness: 44,
      },
    ],
    axes: [
      { id: "value", format: "compact", position: "left" },
      { id: "rate", format: "percent", position: "right" },
    ],
    summary: "Valor devolvido e taxa de devolução por mês.",
  };
}
