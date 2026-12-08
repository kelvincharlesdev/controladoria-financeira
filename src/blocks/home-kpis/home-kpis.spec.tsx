import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";

import { HomeKpis, buildHomeKpiCards } from "./home-kpis";

describe("buildHomeKpiCards", () => {
  it("formats the seed KPIs and notes", () => {
    const cards = buildHomeKpiCards(
      {
        revenueTotal: 75000,
        expenseTotal: 39600,
        result: 35400,
        margin: 0.472,
        hasRevenue: true,
      },
      6,
    );

    expect(cards.map((card) => card.label)).toEqual([
      "Receita Líquida",
      "Despesas Totais",
      "Resultado Operacional",
      "Margem Operacional",
    ]);
    expect(cards[0].value).toBe(formatCurrency(75000));
    expect(cards[1].value).toBe(formatCurrency(39600));
    expect(cards[2].value).toBe(formatCurrency(35400));
    expect(cards[3].value).toBe(formatPercent(0.472));
    expect(cards[0].note).toBe("6 mês(es) selecionado(s)");
    expect(cards[1].note).toBe("Despesas realizadas no período");
    expect(cards[2].note).toBe("Faturamento acima das despesas");
    expect(cards[3].note).toBe("Resultado operacional ÷ receita líquida");
  });

  it("uses the legacy fallbacks without positive revenue", () => {
    const cards = buildHomeKpiCards(
      {
        revenueTotal: 0,
        expenseTotal: 50,
        result: -50,
        margin: null,
        hasRevenue: false,
      },
      3,
    );

    expect(cards[0].value).toBe("Aguardando");
    expect(cards[2].value).toBe("Aguardando");
    expect(cards[2].note).toBe("Sem faturamento comparável");
    expect(cards[3].value).toBe("—");
  });

  it("notes expenses above revenue for a negative result", () => {
    const cards = buildHomeKpiCards(
      {
        revenueTotal: 100,
        expenseTotal: 150,
        result: -50,
        margin: -0.5,
        hasRevenue: true,
      },
      1,
    );

    expect(cards[2].note).toBe("Despesas acima do faturamento");
  });
});

describe("HomeKpis", () => {
  it("renders the four legacy KPI cards", () => {
    const html = renderToStaticMarkup(
      <HomeKpis
        totals={{
          revenueTotal: 75000,
          expenseTotal: 39600,
          result: 35400,
          margin: 0.472,
          hasRevenue: true,
        }}
        monthCount={6}
      />,
    );

    expect(html).toContain("Receita Líquida");
    expect(html).toContain("Despesas Totais");
    expect(html).toContain("Resultado Operacional");
    expect(html).toContain("Margem Operacional");
    expect(html).toContain(formatCurrency(75000));
  });
});
