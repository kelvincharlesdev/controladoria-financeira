import type { ChartCanvasProps, ChartSeries } from "@/components/chart-canvas";

export interface IndicatorTrendChartParams {
  name: string;
  dates: readonly string[];
  values: readonly number[];
  min: number | null;
  max: number | null;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function indicatorTrendChart(params: IndicatorTrendChartParams): ChartCanvasProps {
  const labels = params.dates.map(formatDate);
  const series: ChartSeries[] = [
    {
      label: params.name,
      kind: "line",
      data: params.values,
      color: "#2878bd",
      axis: "value",
    },
  ];

  if (params.min !== null) {
    series.push({
      label: "Meta mínima",
      kind: "line",
      data: params.values.map(() => params.min),
      color: "#ffff8d",
      axis: "value",
      dash: [6, 5],
    });
  }

  if (params.max !== null) {
    series.push({
      label: "Meta máxima",
      kind: "line",
      data: params.values.map(() => params.max),
      color: "#16856b",
      axis: "value",
      dash: [6, 5],
    });
  }

  return {
    ariaLabel: "Evolução semanal — medições e faixa gerencial do indicador selecionado",
    labels,
    series,
    axes: [{ id: "value", format: "number", position: "left", beginAtZero: false }],
    summary: "Medições do indicador selecionado e as metas mínima e máxima ao longo do período.",
  };
}
