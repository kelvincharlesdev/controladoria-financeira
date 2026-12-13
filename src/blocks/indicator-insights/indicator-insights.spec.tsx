import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IndicatorInsights } from "./indicator-insights";

const insights = [
  {
    level: "critical" as const,
    title: "Liquidez Imediata requer atenção prioritária",
    text: "Último valor 0,00, frente à meta de 0,25 a 0,30.",
  },
  {
    level: "warning" as const,
    title: "Movimento a acompanhar",
    text: "Liquidez Geral merece acompanhamento pela evolução semanal.",
  },
];

describe("IndicatorInsights", () => {
  it("renders the legacy panel and insight cards", () => {
    const html = renderToStaticMarkup(<IndicatorInsights insights={insights} />);

    expect(html).toContain("Análise gerencial");
    expect(html).toContain("Principais movimentos que merecem leitura no período.");
    expect(html).toContain("Liquidez Imediata requer atenção prioritária");
    expect(html).toContain("Movimento a acompanhar");
  });

  it("renders no insight card without insights", () => {
    const html = renderToStaticMarkup(<IndicatorInsights insights={[]} />);

    expect(html).toContain("Análise gerencial");
    expect(html).not.toContain("requer atenção prioritária");
    expect(html).not.toContain("Movimento a acompanhar");
  });
});
