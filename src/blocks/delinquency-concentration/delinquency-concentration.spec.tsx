import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { delinquencyConcentrationChart } from "./chart-models";
import { DelinquencyConcentration } from "./delinquency-concentration";

describe("DelinquencyConcentration", () => {
  it("renders the legacy panel, risk legend, and labeled chart", () => {
    const html = renderToStaticMarkup(
      <DelinquencyConcentration
        chart={delinquencyConcentrationChart([
          { name: "Credor C", returned: 300, risk: "critical" },
        ])}
      />,
    );

    expect(html).toContain("Concentração de devoluções");
    expect(html).toContain(
      "Credores com maior impacto acumulado no período. O tamanho da barra representa o valor devolvido; a cor indica a taxa de devolução.",
    );
    expect(html).toContain("Ideal ≤ 3%");
    expect(html).toContain("Atenção &gt; 3% até 5%");
    expect(html).toContain("Crítico &gt; 5%");
    expect(html).toContain('aria-label="Concentração de devoluções por credor"');
  });
});
