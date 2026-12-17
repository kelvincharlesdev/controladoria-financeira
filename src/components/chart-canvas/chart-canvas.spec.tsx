import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/core/format";

import { ChartCanvas, ChartFailureMessage, buildDatasets, buildOptions } from "./chart-canvas";
import { CHART_COMPONENT_NAMES, prefersReducedMotion } from "./chart-runtime";

function renderChart(): string {
  return renderToStaticMarkup(
    <ChartCanvas
      ariaLabel="Faturamento x Despesas — evolução mensal em reais"
      labels={["Jan", "Fev"]}
      series={[
        { label: "Faturamento", kind: "bar", data: [100, 200], color: "#0f4c5c" },
        { label: "Despesas", kind: "bar", data: [80, 90], color: "#8ecae6" },
      ]}
      summary="Faturamento e despesas por mês."
    />,
  );
}

describe("buildDatasets", () => {
  it("applies borderDash only to dashed line series", () => {
    const datasets = buildDatasets(
      [
        {
          label: "Projeção",
          kind: "line",
          data: [1, 2],
          color: "#ff1744",
          dash: [7, 5],
        },
        { label: "Realizado", kind: "line", data: [1, 2], color: "#0f8f9d" },
        { label: "Despesa", kind: "bar", data: [1, 2], color: "#2878bd", dash: [3, 5] },
      ],
      "x",
    );

    expect(datasets[0].borderDash).toEqual([7, 5]);
    expect(datasets[1].borderDash).toBeUndefined();
    expect(datasets[2].borderDash).toBeUndefined();
  });

  it("applies the optional line fill and background overrides", () => {
    const datasets = buildDatasets(
      [
        {
          label: "Comprometimento",
          kind: "line",
          data: [1, 2],
          color: "#ff1744",
          background: "rgba(255,23,68,.10)",
          fill: true,
        },
        { label: "Padrão", kind: "line", data: [1, 2], color: "#0f8f9d" },
      ],
      "x",
    );

    expect(datasets[0].backgroundColor).toBe("rgba(255,23,68,.10)");
    expect(datasets[0].fill).toBe(true);
    expect(datasets[1].backgroundColor).toBe("#0f8f9d");
    expect(datasets[1].fill).toBe(false);
  });
});

describe("ChartCanvas", () => {
  it("renders canvas markup without a DOM", () => {
    const html = renderChart();

    expect(html).toContain("<canvas");
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Faturamento x Despesas — evolução mensal em reais"');
  });

  it("exposes the text summary to assistive technology", () => {
    const html = renderChart();

    expect(html).toContain("<figcaption");
    expect(html).toContain("Faturamento e despesas por mês.");
  });

  it("renders without throwing when axes are provided", () => {
    const html = renderToStaticMarkup(
      <ChartCanvas
        ariaLabel="Inadimplência"
        labels={["Jan"]}
        series={[
          { label: "Taxa", kind: "line", data: [1], color: "#245b8f", axis: "rate" },
          { label: "Valor", kind: "bar", data: [10], color: "#0f4c5c" },
        ]}
        axes={[
          { id: "value", format: "compact", position: "left" },
          { id: "rate", format: "percent", position: "right" },
        ]}
      />,
    );

    expect(html).toContain('aria-label="Inadimplência"');
  });
});

describe("buildOptions currency format", () => {
  const series = [
    {
      label: "Parcelas",
      kind: "line" as const,
      data: [1234.5] as const,
      color: "#ff1744",
      axis: "value" as const,
    },
  ];

  it("formats currency ticks and tooltips with zero decimals", () => {
    const options = buildOptions(
      [{ id: "value", format: "currency", position: "left" }],
      "x",
      false,
      series,
    ) as {
      scales: Record<string, { ticks: { callback: (value: number | string) => string } }>;
      plugins: { tooltip: { callbacks: { label: (context: unknown) => string } } };
    };

    expect(options.scales.value.ticks.callback(1234.5)).toBe(formatCurrency(1234.5));
    expect(
      options.plugins.tooltip.callbacks.label({
        datasetIndex: 0,
        raw: 1234.5,
        parsed: { x: 0, y: 1234.5 },
      }),
    ).toBe(`Parcelas: ${formatCurrency(1234.5)}`);
  });
});

describe("buildOptions beginAtZero", () => {
  const series = [{ label: "Indicador", kind: "line" as const, data: [3.8] as const, color: "#2878bd" }];

  it("defaults each value axis to begin at zero", () => {
    const options = buildOptions(
      [{ id: "value", format: "compact", position: "left" }],
      "x",
      true,
      series,
    ) as { scales: Record<string, { beginAtZero: boolean }> };

    expect(options.scales.value.beginAtZero).toBe(true);
  });

  it("honors an explicit non-zero baseline", () => {
    const options = buildOptions(
      [{ id: "value", format: "compact", position: "left", beginAtZero: false }],
      "x",
      true,
      series,
    ) as { scales: Record<string, { beginAtZero: boolean }> };

    expect(options.scales.value.beginAtZero).toBe(false);
  });

  it("honors the baseline for a horizontal value axis", () => {
    const options = buildOptions(
      [{ id: "value", format: "compact", position: "left", beginAtZero: false }],
      "y",
      false,
      series,
    ) as { scales: Record<string, { beginAtZero: boolean }> };

    expect(options.scales.x.beginAtZero).toBe(false);
  });
});

describe("buildOptions animation", () => {
  const series = [{ label: "Indicador", kind: "line" as const, data: [1] as const, color: "#2878bd" }];

  it("keeps the default animated behavior", () => {
    const options = buildOptions(
      [{ id: "value", format: "compact", position: "left" }],
      "x",
      false,
      series,
    );

    expect("animation" in options).toBe(false);
  });

  it("disables animation when requested", () => {
    const options = buildOptions(
      [{ id: "value", format: "compact", position: "left" }],
      "x",
      false,
      series,
      false,
    );

    expect(options.animation).toBe(false);
  });

  it("disables animation on a horizontal axis", () => {
    const options = buildOptions(
      [{ id: "value", format: "compact", position: "left" }],
      "y",
      false,
      series,
      false,
    );

    expect(options.animation).toBe(false);
  });
});

describe("chart runtime", () => {
  it("registers only the required chart.js components", () => {
    expect([...CHART_COMPONENT_NAMES]).toEqual([
      "BarController",
      "LineController",
      "CategoryScale",
      "LinearScale",
      "BarElement",
      "LineElement",
      "PointElement",
      "Tooltip",
      "Legend",
      "Filler",
    ]);
  });

  it("treats reduced motion as disabled without a browser", () => {
    expect(prefersReducedMotion()).toBe(false);
  });

  it("renders a pt-BR chart failure message", () => {
    const html = renderToStaticMarkup(<ChartFailureMessage />);

    expect(html).toContain('role="status"');
    expect(html).toContain("Não foi possível carregar o gráfico.");
  });
});
