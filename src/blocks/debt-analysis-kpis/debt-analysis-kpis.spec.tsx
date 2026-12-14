import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtAnalysisKpis } from "./debt-analysis-kpis";

describe("DebtAnalysisKpis", () => {
  it("renders the four legacy cards with their accents and notes", () => {
    const html = renderToStaticMarkup(
      <DebtAnalysisKpis
        kpis={[
          {
            label: "Faturamento médio mensal",
            value: "R$ 1.710.612",
            note: "11 mês(es) fechado(s) com faturamento",
            tone: "blue",
          },
          {
            label: "Serviço médio mensal da dívida",
            value: "R$ 223.291",
            note: "11 mês(es) fechado(s) com pagamento",
            tone: "yellow",
          },
          {
            label: "Pressão consolidada do período",
            value: "17,0%",
            note: "Serviço da dívida ÷ faturamento acumulado",
            tone: "red",
          },
          {
            label: "Cobertura consolidada",
            value: "1,64x",
            note: "Geração acumulada ÷ serviço da dívida correspondente",
            tone: "green",
          },
        ]}
      />,
    );

    expect(html).toContain("Faturamento médio mensal");
    expect(html).toContain("Serviço médio mensal da dívida");
    expect(html).toContain("Pressão consolidada do período");
    expect(html).toContain("Cobertura consolidada");
    expect(html).toContain("#315fb5");
    expect(html).toContain("#d7a928");
    expect(html).toContain("#d94b4b");
    expect(html).toContain("#16856b");
  });
});
