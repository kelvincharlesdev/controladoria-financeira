import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChartCanvas, buildDatasets } from "./chart-canvas";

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
