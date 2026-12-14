import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtMonthlyTable } from "./debt-monthly-table";

describe("DebtMonthlyTable", () => {
  it("renders the monthly rows with tones and the generation note", () => {
    const html = renderToStaticMarkup(
      <DebtMonthlyTable
        rows={[
          {
            month: "Janeiro",
            revenue: "R$ 1.000.000",
            debtService: "R$ 50.000",
            pressure: "5,0%",
            pressureTone: "green",
            generation: "R$ 980.000",
            coverage: "19,60x",
            coverageTone: "green",
          },
          {
            month: "Fevereiro (parcial)",
            revenue: "R$ 1.000",
            debtService: "R$ 5.000",
            pressure: "16,7%",
            pressureTone: "red",
            generation: "R$ 1.000",
            coverage: "0,20x",
            coverageTone: "yellow",
          },
        ]}
      />,
    );

    expect(html).toContain("Evolução mensal · conforme a base");
    expect(html).toContain("Fevereiro (parcial)");
    expect(html).toContain("Geração antes da dívida*");
    expect(html).toContain("#16856b");
    expect(html).toContain("#b42318");
    expect(html).toContain("#9a6b00");
    expect(html).toContain("não substitui fluxo de caixa projetado");
  });
});
