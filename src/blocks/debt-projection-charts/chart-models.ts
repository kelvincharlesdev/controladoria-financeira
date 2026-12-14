import type { ChartCanvasProps } from "@/components/chart-canvas";

export interface DebtChartModel {
  labels: readonly string[];
  totals: readonly number[];
}

export function debtCommitmentChart(model: DebtChartModel): ChartCanvasProps {
  return {
    ariaLabel: "Evolução do comprometimento mensal",
    labels: model.labels,
    series: [
      {
        label: "Comprometimento mensal",
        kind: "line",
        data: model.totals,
        color: "#ff1744",
        background: "rgba(255,23,68,.10)",
        fill: true,
        axis: "value",
      },
    ],
    axes: [{ id: "value", format: "currency", position: "left" }],
    showLegend: false,
    summary: "Soma das parcelas projetadas por mês.",
  };
}

export function debtInstitutionChart(model: DebtChartModel): ChartCanvasProps {
  return {
    ariaLabel: "Total de parcelas projetadas por instituição",
    labels: model.labels,
    series: [
      {
        label: "Exposição total",
        kind: "bar",
        data: model.totals,
        color: "#d6c900",
        background: "#ffff8d",
        axis: "value",
        maxBarThickness: 28,
      },
    ],
    axes: [{ id: "value", format: "currency", position: "left" }],
    indexAxis: "y",
    showLegend: false,
    summary: "Exposição projetada acumulada por instituição.",
  };
}
