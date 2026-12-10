import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatCurrencyDetailed, formatPercent } from "@/core/format";

import {
  RevenueCompare,
  buildRevenueCompareHighlightCards,
  buildRevenueCompareInsightContent,
} from "./revenue-compare";
import type { RevenueCompareInsightData, RevenueCompareRow } from "./revenue-compare";

const labels = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho"];
const revenues = [10000, 11000, 12000, 13000, 14000, 15000];
const expenses = [6500, 6540, 6580, 6620, 6660, 6700];

const rows: RevenueCompareRow[] = labels.map((month, index) => {
  const revenue = revenues[index];
  const expense = expenses[index];
  const previousMonth = index > 0 ? labels[index - 1] : null;
  const previousRevenue = index > 0 ? revenues[index - 1] : 0;
  const previousExpense = index > 0 ? expenses[index - 1] : 0;

  return {
    month,
    revenue,
    hasRevenue: true,
    expense,
    previousMonth,
    revenueGrowth:
      index > 0 && previousRevenue > 0 ? (revenue - previousRevenue) / previousRevenue : null,
    expenseGrowth:
      index > 0 && previousExpense > 0 ? (expense - previousExpense) / previousExpense : null,
    ratio: expense / revenue,
    operationalEfficiency: 1 - expense / revenue,
  };
});

const highlights = {
  latestResult: 8300,
  latestComparableMonth: "Junho",
  topCategory: { category: "Salários", total: 30150 },
  categoryConcentration: 30150 / 39600,
  expenseEvolution: 40 / 6660,
  expenseEvolutionMonth: "Junho",
  expenseEvolutionPreviousMonth: "Maio",
  latestEfficiency: 1 - 6700 / 15000,
  previousComparableMonth: "Maio",
  previousEfficiency: 1 - 6660 / 14000,
  efficiencyDeltaPp: (1 - 6700 / 15000 - (1 - 6660 / 14000)) * 100,
};

const insights: RevenueCompareInsightData[] = [
  {
    kind: "accumulated",
    level: "good",
    accumulatedEfficiency: 35400 / 75000,
    comparison: 35400,
  },
  {
    kind: "latest",
    level: "good",
    month: "Junho",
    revenue: 15000,
    expense: 6700,
    efficiency: 1 - 6700 / 15000,
  },
  { kind: "lowest", level: "warning", month: "Janeiro", efficiency: 1 - 6500 / 10000 },
  { kind: "target", level: "good", targetGap: 13500 },
];

describe("buildRevenueCompareHighlightCards", () => {
  it("builds the seed highlight cards", () => {
    const cards = buildRevenueCompareHighlightCards(rows, labels, highlights);

    expect(cards.map((card) => card.label)).toEqual([
      "Resultado do último mês",
      "Maior concentração de despesa",
      "Evolução das despesas",
      "Eficiência · evolução",
    ]);
    expect(cards[0].value).toBe(formatCurrency(8300));
    expect(cards[0].note).toBe("Junho · faturamento acima das despesas");
    expect(cards[0].tone).toBe("positive");
    expect(cards[1].value).toBe(formatPercent(30150 / 39600));
    expect(cards[1].note).toBe(`Salários · ${formatCurrency(30150)}`);
    expect(cards[1].tone).toBe("negative");
    expect(cards[2].value).toBe(`Alta de ${formatPercent(40 / 6660)}`);
    expect(cards[2].note).toBe("Junho vs. Maio");
    expect(cards[2].tone).toBe("negative");
    expect(cards[3].value).toBe(formatPercent(1 - 6700 / 15000));
    expect(cards[3].note).toBe("Melhora de 2,9 p.p. vs. Maio");
    expect(cards[3].tone).toBe("positive");
  });
});

describe("buildRevenueCompareInsightContent", () => {
  it("builds the seed insight titles", () => {
    expect(buildRevenueCompareInsightContent(insights[0]).title).toBe(
      `Eficiência acumulada de ${formatPercent(35400 / 75000)}`,
    );
    expect(buildRevenueCompareInsightContent(insights[1]).title).toBe(
      "Junho: resultado mensal positivo",
    );
    expect(buildRevenueCompareInsightContent(insights[2]).title).toBe(
      "Janeiro teve a menor eficiência do período",
    );
    expect(buildRevenueCompareInsightContent(insights[3]).title).toBe(
      "Faturamento acumulado acima da meta",
    );
  });

  it("builds the pending warning", () => {
    const content = buildRevenueCompareInsightContent({
      kind: "pending",
      level: "warning",
      pendingMonths: ["Maio", "Junho"],
    });

    expect(content.title).toBe("Faturamento ainda não informado para Maio, Junho");
    expect(content.text).toContain("permanecem visíveis");
  });
});

describe("RevenueCompare", () => {
  it("renders the panel, pill, highlight cards, chart, insights, and table", () => {
    const html = renderToStaticMarkup(
      <RevenueCompare
        rows={rows}
        labels={labels}
        highlights={highlights}
        pill={{ level: "good", label: "Eficiência acumulada positiva" }}
        insights={insights}
      />,
    );

    expect(html).toContain("Faturamento X Despesas");
    expect(html).toContain("Eficiência = (Faturamento − Despesas) ÷ Faturamento");
    expect(html).toContain("Eficiência acumulada positiva");
    expect(html).toContain("Resultado do último mês");
    expect(html).toContain(
      'aria-label="Faturamento x Despesas — evolução mensal em reais e eficiência operacional"',
    );
    expect(html).toContain("Eficiência acumulada de 47,2%");
    expect(html).toContain("Despesas sobre faturamento");
    expect(html).toContain("Faturamento vs mês anterior");
    expect(html).toContain("Eficiência operacional");
    expect(html).toContain(formatCurrencyDetailed(10000));
    expect(html).toContain(formatPercent(6500 / 10000));
    expect(html).toContain(formatPercent(1 - 6700 / 15000));
  });

  it("renders the empty state", () => {
    const html = renderToStaticMarkup(
      <RevenueCompare
        rows={[]}
        labels={[]}
        highlights={{
          latestResult: null,
          latestComparableMonth: null,
          topCategory: null,
          categoryConcentration: null,
          expenseEvolution: null,
          expenseEvolutionMonth: null,
          expenseEvolutionPreviousMonth: null,
          latestEfficiency: null,
          previousComparableMonth: null,
          previousEfficiency: null,
          efficiencyDeltaPp: null,
        }}
        pill={{ level: "warning", label: "Aguardando base comparável" }}
        insights={[]}
      />,
    );

    expect(html).toContain("Não há dados no período selecionado.");
  });

  it("renders a month awaiting revenue", () => {
    const waiting: RevenueCompareRow = {
      month: "Janeiro",
      revenue: 0,
      hasRevenue: false,
      expense: 500,
      previousMonth: "Dezembro",
      revenueGrowth: null,
      expenseGrowth: 0.1,
      ratio: null,
      operationalEfficiency: null,
    };
    const html = renderToStaticMarkup(
      <RevenueCompare
        rows={[waiting]}
        labels={["Janeiro"]}
        highlights={{
          latestResult: null,
          latestComparableMonth: null,
          topCategory: null,
          categoryConcentration: null,
          expenseEvolution: null,
          expenseEvolutionMonth: "Janeiro",
          expenseEvolutionPreviousMonth: null,
          latestEfficiency: null,
          previousComparableMonth: null,
          previousEfficiency: null,
          efficiencyDeltaPp: null,
        }}
        pill={{ level: "warning", label: "Aguardando faturamento de Janeiro" }}
        insights={[]}
      />,
    );

    expect(html).toContain("Aguardando");
    expect((html.match(/Aguardando faturamento/g) ?? []).length).toBe(4);
  });
});
