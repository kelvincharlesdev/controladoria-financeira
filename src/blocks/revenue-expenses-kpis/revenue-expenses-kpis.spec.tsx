import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";

import { RevenueExpensesKpis, buildRevenueExpensesKpiCards } from "./revenue-expenses-kpis";

const seedData = {
  comparableRevenue: 75000,
  expense: 39600,
  result: 35400,
  efficiency: 0.472,
  pendingMonths: [],
  monthCount: 6,
  revenueNote: "6 meses selecionados · Janeiro parcial até 01/01",
  expenseNote: "6 meses selecionados · Janeiro parcial até 01/01",
};

describe("buildRevenueExpensesKpiCards", () => {
  it("builds the seed executive cards", () => {
    const cards = buildRevenueExpensesKpiCards(seedData);

    expect(cards.map((card) => card.label)).toEqual([
      "Faturamento acumulado",
      "Despesa realizada",
      "Resultado operacional gerencial",
      "Eficiência",
    ]);
    expect(cards[0].value).toBe(formatCurrency(75000));
    expect(cards[0].note).toBe(seedData.revenueNote);
    expect(cards[0].tone).toBe("blue");
    expect(cards[1].value).toBe(formatCurrency(39600));
    expect(cards[1].tone).toBe("teal");
    expect(cards[2].value).toBe(formatCurrency(35400));
    expect(cards[2].note).toContain("Faturamento acima das despesas");
    expect(cards[2].tone).toBe("green");
    expect(cards[3].value).toBe(formatPercent(0.472));
    expect(cards[3].tone).toBe("green");
  });

  it("appends the partial-month suffix to result and efficiency notes", () => {
    const cards = buildRevenueExpensesKpiCards({
      ...seedData,
      partialSuffix: " · Janeiro parcial até 01/01",
    });

    expect(cards[2].note).toBe(
      "Faturamento acima das despesas considerando todas as despesas do período selecionado · Janeiro parcial até 01/01",
    );
    expect(cards[3].note).toBe(
      "Percentual do faturamento que permanece após as despesas desta análise · Janeiro parcial até 01/01",
    );
  });

  it("shows Aguardando when there is no comparable revenue", () => {
    const cards = buildRevenueExpensesKpiCards({
      ...seedData,
      comparableRevenue: 0,
      result: -39600,
      efficiency: null,
      pendingMonths: ["Janeiro"],
      revenueNote:
        "Base comparável até o último mês com faturamento; Janeiro aguardando faturamento",
      expenseNote: "Todo o período selecionado, incluindo despesas dos meses sem faturamento",
    });

    expect(cards[0].value).toBe("Aguardando");
    expect(cards[2].value).toBe("Aguardando");
    expect(cards[2].tone).toBe("yellow");
    expect(cards[3].value).toBe("Aguardando");
    expect(cards[3].note).toBe("Será calculada quando houver faturamento");
  });
});

describe("RevenueExpensesKpis", () => {
  it("renders the four accent cards", () => {
    const html = renderToStaticMarkup(<RevenueExpensesKpis data={seedData} />);

    expect(html).toContain("Faturamento acumulado");
    expect(html).toContain("Despesa realizada");
    expect(html).toContain("Resultado operacional gerencial");
    expect(html).toContain("Eficiência");
    expect(html).toContain(formatCurrency(75000));
    expect(html).toContain(formatPercent(0.472));
    expect(html).toContain("#2878bd");
    expect(html).toContain("#0f8f9d");
  });
});
