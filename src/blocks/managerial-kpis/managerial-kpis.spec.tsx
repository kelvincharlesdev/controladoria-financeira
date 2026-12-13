import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ManagerialKpis } from "./managerial-kpis";

const kpis = [
  {
    label: "Pressão dos investimentos",
    value: "28,1%",
    note: "Meta gerencial de pressão: 2% a 5% do faturamento\nAnálise: Acima da faixa.\nComparativo: Outubro: 7,6% · ↑ 20,6% pontos percentuais",
    tone: "indigo" as const,
  },
  {
    label: "Pressão sobre empréstimos",
    value: "53,1%",
    note: "Composição: Rotativo + principal/amortização + juros de empréstimos",
    tone: "indigo" as const,
  },
];

describe("ManagerialKpis", () => {
  it("renders the legacy panel, month filter, and cards", () => {
    const html = renderToStaticMarkup(
      <ManagerialKpis
        monthOptions={[
          { index: 0, month: "Janeiro" },
          { index: 10, month: "Novembro" },
        ]}
        selectedMonth={10}
        kpis={kpis}
        emptyLabel={null}
        onMonthChange={() => {}}
      />,
    );

    expect(html).toContain("Indicadores gerenciais");
    expect(html).toContain("Mês analisado");
    expect(html).toContain("Janeiro");
    expect(html).toContain("Novembro");
    expect(html).toContain("Pressão dos investimentos");
    expect(html).toContain("28,1%");
    expect(html).toContain("Pressão sobre empréstimos");
  });

  it("renders the legacy empty state without closed months", () => {
    const html = renderToStaticMarkup(
      <ManagerialKpis
        monthOptions={[]}
        selectedMonth={null}
        kpis={[]}
        emptyLabel="Sem base para análise."
        onMonthChange={() => {}}
      />,
    );

    expect(html).toContain("Sem base para análise.");
    expect(html).not.toContain("Mês analisado");
  });
});
