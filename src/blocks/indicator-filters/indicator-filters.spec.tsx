import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IndicatorFilters } from "./indicator-filters";

const options = [
  { id: "current", name: "Liquidez Corrente" },
  { id: "dry", name: "Liquidez Seca" },
  { id: "immediate", name: "Liquidez Imediata" },
  { id: "general", name: "Liquidez Geral" },
  { id: "solvency", name: "Grau de Solvência" },
];

describe("IndicatorFilters", () => {
  it("renders the legacy filter labels and options", () => {
    const html = renderToStaticMarkup(
      <IndicatorFilters
        indicatorId="current"
        range={12}
        indicatorOptions={options}
        onIndicatorChange={() => {}}
        onRangeChange={() => {}}
      />,
    );

    expect(html).toContain("Indicador no gráfico");
    expect(html).toContain("Janela semanal");
    expect(html).toContain("Liquidez Corrente");
    expect(html).toContain("Grau de Solvência");
    expect(html).toContain("Últimas 8 semanas");
    expect(html).toContain("Últimas 12 semanas");
    expect(html).toContain("Últimas 24 semanas");
    expect(html).toContain("Últimas 52 semanas");
  });
});
