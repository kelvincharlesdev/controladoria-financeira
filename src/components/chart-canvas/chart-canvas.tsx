"use client";

import { useEffect, useRef } from "react";

export type ChartSeriesKind = "bar" | "line";
export type ChartAxisFormat = "compact" | "percent";
export type ChartAxisId = "value" | "rate";

export interface ChartSeries {
  label: string;
  kind: ChartSeriesKind;
  data: readonly (number | null)[];
  color: string;
  axis?: ChartAxisId;
}

export interface ChartAxis {
  id: ChartAxisId;
  format: ChartAxisFormat;
  position: "left" | "right";
}

export interface ChartCanvasProps {
  ariaLabel: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  axes?: readonly ChartAxis[];
  summary?: string;
}

interface ChartLike {
  destroy: () => void;
}

type ChartConstructor = new (canvas: HTMLCanvasElement, config: unknown) => ChartLike;

const DEFAULT_AXES: readonly ChartAxis[] = [{ id: "value", format: "compact", position: "left" }];

function compactAxisTick(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;

  return String(value);
}

function buildOptions(axes: readonly ChartAxis[]): Record<string, unknown> {
  const axisList = axes.length ? axes : DEFAULT_AXES;
  const scales: Record<string, unknown> = {
    x: { grid: { display: false }, ticks: { font: { size: 9 } } },
  };

  axisList.forEach((axis) => {
    scales[axis.id] = {
      beginAtZero: true,
      position: axis.position,
      grid: axis.position === "right" ? { drawOnChartArea: false } : { color: "#edf0f3" },
      ticks: {
        font: { size: 9 },
        callback: (value: number | string) =>
          axis.format === "percent" ? `${value}%` : compactAxisTick(Number(value)),
      },
    };
  });

  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top",
        labels: { boxWidth: 8, font: { size: 10 } },
      },
    },
    scales,
  };
}

function buildDatasets(series: readonly ChartSeries[]): Record<string, unknown>[] {
  return series.map((item) => ({
    type: item.kind,
    label: item.label,
    data: [...item.data],
    backgroundColor: item.color,
    borderColor: item.color,
    borderRadius: item.kind === "bar" ? 5 : 0,
    borderWidth: item.kind === "line" ? 2 : undefined,
    pointBackgroundColor: item.color,
    pointRadius: item.kind === "line" ? 3 : undefined,
    tension: item.kind === "line" ? 0.3 : undefined,
    fill: false,
    yAxisID: item.axis ?? "value",
  }));
}

export function ChartCanvas({
  ariaLabel,
  labels,
  series,
  axes = DEFAULT_AXES,
  summary,
}: ChartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configKey = JSON.stringify({ labels, series, axes });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parsed = JSON.parse(configKey) as {
      labels: string[];
      series: ChartSeries[];
      axes: ChartAxis[];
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
            datasets: buildDatasets(parsed.series),
          },
          options: buildOptions(parsed.axes),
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
