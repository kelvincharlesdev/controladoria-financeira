import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtProjectionKpis } from "./debt-projection-kpis";

describe("DebtProjectionKpis", () => {
  it("renders the five projection cards", () => {
    const html = renderToStaticMarkup(
      <DebtProjectionKpis
        kpis={[
          {
            label: "Total de parcelas futuras",
            value: "R$ 4.050",
            detail: "Soma dos compromissos projetados",
          },
          { label: "Compromisso inicial", value: "R$ 1.500", detail: "nov. de 26" },
          { label: "Pico mensal", value: "R$ 1.500", detail: "nov. de 26" },
          {
            label: "Último compromisso mensal",
            value: "R$ 1.200",
            detail: "jan. de 27",
          },
          {
            label: "Redução mensal no período",
            value: "R$ 300",
            detail: "Comparação entre início e fim",
          },
        ]}
      />,
    );

    expect(html).toContain("Total de parcelas futuras");
    expect(html).toContain("Compromisso inicial");
    expect(html).toContain("Pico mensal");
    expect(html).toContain("Último compromisso mensal");
    expect(html).toContain("Redução mensal no período");
    expect(html).toContain("nov. de 26");
    expect(html).toContain("jan. de 27");
  });
});
