"use client";

import { useEffect, useRef } from "react";

import {
  formatCurrency,
  formatCurrencyDetailed,
  formatNumber,
  formatPercent,
} from "@/core/format";

export type ChartSeriesKind = "bar" | "line";
export type ChartAxisFormat = "compact" | "percent" | "number" | "currency";
export type ChartAxisId = "value" | "rate";

export interface ChartSeries {
  label: string;
  kind: ChartSeriesKind;
  data: readonly (number | null)[];
  color: string;
  axis?: ChartAxisId;
  colors?: readonly string[];
  background?: string;
  fill?: boolean;
  maxBarThickness?: number;
  dash?: readonly number[];
}

export interface ChartAxis {
  id: ChartAxisId;
  format: ChartAxisFormat;
  position: "left" | "right";
  beginAtZero?: boolean;
}

export interface ChartCanvasProps {
  ariaLabel: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  axes?: readonly ChartAxis[];
  summary?: string;
  indexAxis?: "x" | "y";
  showLegend?: boolean;
}

interface ChartLike {
  destroy: () => void;
}

type ChartConstructor = new (canvas: HTMLCanvasElement, config: unknown) => ChartLike;

interface TooltipItemContext {
  datasetIndex: number;
  raw: unknown;
  parsed: { x: number | string; y: number | string };
}

const DEFAULT_AXES: readonly ChartAxis[] = [{ id: "value", format: "compact", position: "left" }];

function compactAxisTick(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;

  return String(value);
}

function formatTickValue(value: number | string, format: ChartAxisFormat): string {
  if (format === "percent") return `${value}%`;
  if (format === "number") return formatNumber(Number(value));
  if (format === "currency") return formatCurrency(Number(value));

  return compactAxisTick(Number(value));
}

export function buildOptions(
  axes: readonly ChartAxis[],
  indexAxis: "x" | "y",
  showLegend: boolean,
  series: readonly ChartSeries[],
): Record<string, unknown> {
  const axisList = axes.length ? axes : DEFAULT_AXES;
  const legend = {
    display: showLegend,
    position: "top",
    labels: { boxWidth: 8, font: { size: 10 } },
  };
  const tooltip = {
    callbacks: {
      label: (context: TooltipItemContext) => {
        const item = series[context.datasetIndex];
        const raw =
          typeof context.raw === "number"
            ? context.raw
            : Number(indexAxis === "y" ? context.parsed.x : context.parsed.y);
        const value = Number.isFinite(raw) ? raw : 0;
        const axisFormat = item?.axis
          ? (axisList.find((axis) => axis.id === item.axis)?.format ?? "compact")
          : "compact";
        const formatted =
          axisFormat === "percent"
            ? formatPercent(value / 100)
            : axisFormat === "number"
              ? formatNumber(value)
              : axisFormat === "currency"
                ? formatCurrency(value)
                : formatCurrencyDetailed(value);

        return `${item?.label ?? ""}: ${formatted}`;
      },
    },
  };

  if (indexAxis === "y") {
    const valueAxis = axisList[0];
    const valueFormat = valueAxis?.format ?? "compact";
    const beginAtZero = valueAxis?.beginAtZero ?? true;

    return {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend, tooltip },
      scales: {
        x: {
          beginAtZero,
          grid: { color: "#edf0f3" },
          ticks: {
            font: { size: 9 },
            callback: (value: number | string) => formatTickValue(value, valueFormat),
          },
        },
        y: {
          grid: { display: false },
          ticks: { font: { size: 9 } },
        },
      },
    };
  }

  const scales: Record<string, unknown> = {
    x: { grid: { display: false }, ticks: { font: { size: 9 } } },
  };

  axisList.forEach((axis) => {
    scales[axis.id] = {
      beginAtZero: axis.beginAtZero ?? true,
      position: axis.position,
      grid: axis.position === "right" ? { drawOnChartArea: false } : { color: "#edf0f3" },
      ticks: {
        font: { size: 9 },
        callback: (value: number | string) => formatTickValue(value, axis.format),
      },
    };
  });

  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend, tooltip },
    scales,
  };
}

export function buildDatasets(
  series: readonly ChartSeries[],
  indexAxis: "x" | "y",
): Record<string, unknown>[] {
  return series.map((item) => {
    const dataset: Record<string, unknown> = {
      type: item.kind,
      label: item.label,
      data: [...item.data],
      backgroundColor: item.background ?? (item.colors ? [...item.colors] : item.color),
      borderColor: item.color,
      borderRadius: item.kind === "bar" ? 5 : 0,
      borderWidth: item.kind === "line" ? 2 : undefined,
      borderDash: item.kind === "line" && item.dash ? [...item.dash] : undefined,
      pointBackgroundColor: item.color,
      pointRadius: item.kind === "line" ? 3 : undefined,
      tension: item.kind === "line" ? 0.3 : undefined,
      fill: item.fill ?? false,
      maxBarThickness: item.maxBarThickness,
    };

    if (indexAxis === "x") dataset.yAxisID = item.axis ?? "value";

    return dataset;
  });
}

export function ChartCanvas({
  ariaLabel,
  labels,
  series,
  axes = DEFAULT_AXES,
  summary,
  indexAxis = "x",
  showLegend = indexAxis !== "y",
}: ChartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configKey = JSON.stringify({ labels, series, axes, indexAxis, showLegend });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parsed = JSON.parse(configKey) as {
      labels: string[];
      series: ChartSeries[];
      axes: ChartAxis[];
      indexAxis: "x" | "y";
      showLegend: boolean;
    };
    let cancelled = false;
    let chart: ChartLike | null = null;

    void import("chart.js/auto")
      .then((module) => {
        const Chart = (module as unknown as { default: ChartConstructor }).default;
        if (cancelled || !canvasRef.current) return;

        chart = new Chart(canvasRef.current, {
          type: "bar",
          data: {
            labels: parsed.labels,
            datasets: buildDatasets(parsed.series, parsed.indexAxis),
          },
          options: buildOptions(parsed.axes, parsed.indexAxis, parsed.showLegend, parsed.series),
        });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      chart?.destroy();
    };
  }, [configKey]);

  return (
    <figure className="m-0">
      <div className="relative h-[280px] w-full">
        <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />
      </div>
      <figcaption className="sr-only">{summary ?? ariaLabel}</figcaption>
    </figure>
  );
}
