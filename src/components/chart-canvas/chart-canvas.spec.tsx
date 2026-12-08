import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChartCanvas } from "./chart-canvas";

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
