import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BudgetKpis, type BudgetKpiCard } from "./budget-kpis";

const cards: BudgetKpiCard[] = [
  {
    label: "Orçamento acumulado",
    value: "R$ 40.200",
    note: "6 meses analisados",
    tone: "navy",
  },
  {
    label: "Realizado acumulado",
    value: "R$ 39.600",
    note: "98,5% de execução",
    tone: "blue",
  },
  {
    label: "Desvio acumulado",
    value: "-R$ 600",
    note: "Abaixo do orçamento",
    tone: "green",
  },
  {
    label: "Folga do último mês",
    value: "1,5%",
    note: "Abaixo do orçamento gerencial comparável",
    tone: "green",
  },
];

describe("BudgetKpis", () => {
  it("renders the four accumulation cards with legacy accents", () => {
    const html = renderToStaticMarkup(<BudgetKpis kpis={cards} />);

    for (const card of cards) {
      expect(html).toContain(card.label);
      expect(html).toContain(card.value);
      expect(html).toContain(card.note);
    }

    expect(html).toContain("border-top-color:#102a43");
    expect(html).toContain("border-top-color:#2878bd");
    expect(html.match(/border-top-color:#16856b/g)).toHaveLength(2);
  });
});
