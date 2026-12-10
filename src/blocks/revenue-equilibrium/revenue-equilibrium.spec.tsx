import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/core/format";

import { RevenueEquilibrium, buildEquilibriumSummaryCards } from "./revenue-equilibrium";
import type { RevenueEquilibriumData } from "./revenue-equilibrium";

const data: RevenueEquilibriumData = {
  currentMonth: "Janeiro",
  daysInMonth: 31,
  elapsedDays: 1,
  realized: 10000,
  forecast: 310000,
  target: 9000,
  budget: 7000,
  budgetGap: 301000,
  projectedResult: 303000,
  projectedDeficit: 0,
  historicalLabel: "Histórico insuficiente",
  future: [{ month: "Fevereiro", forecast: 310000, required: 250000, target: 9500, budget: 7000 }],
  daily: {
    labels: ["01", "02"],
    budget: [300, 600],
    actual: [10000, null],
    forecast: [10000, 310000],
    required: [8000, 16000],
  },
  targetReading: "A projeção supera a meta orçamentária do mês em R$ 301.000.",
  futureSummary: "Fevereiro: vender R$ 250.000; projeção histórica R$ 310.000",
};

describe("buildEquilibriumSummaryCards", () => {
  it("builds the four summary cards", () => {
    const cards = buildEquilibriumSummaryCards(data);

    expect(cards.map((card) => card.label)).toEqual([
      "Faturamento realizado — Janeiro",
      "Projeção de fechamento",
      "Meta orçamentária — Janeiro",
      "Diferença para a meta",
    ]);
    expect(cards[0].value).toBe(formatCurrency(10000));
    expect(cards[0].note).toBe("1 de 31 dias corridos considerados");
    expect(cards[1].value).toBe(formatCurrency(310000));
    expect(cards[1].level).toBe("good");
    expect(cards[2].value).toBe(formatCurrency(9000));
    expect(cards[3].value).toBe(formatCurrency(301000));
    expect(cards[3].note).toBe("Tendência acima da meta");
  });
});

describe("RevenueEquilibrium", () => {
  it("renders the summary, future card, chart, and insights", () => {
    const html = renderToStaticMarkup(<RevenueEquilibrium data={data} />);

    expect(html).toContain("Projeção de faturamento — histórico e realizado");
    expect(html).toContain("Faturamento realizado — Janeiro");
    expect(html).toContain("Meta para equilíbrio — Fevereiro");
    expect(html).toContain(formatCurrency(250000));
    expect(html).toContain("Projeção histórica:");
    expect(html).toContain("Orçamento de despesas:");
    expect(html).toContain("Vs. meta orçamentária: +");
    expect(html).toContain("Vs. equilíbrio: +");
    expect(html).toContain(
      'aria-label="Projeção de faturamento — curvas diárias de meta, realizado, projeção e equilíbrio"',
    );
    expect(html).toContain("Leitura da projeção — Janeiro");
    expect(html).toContain("Quanto precisamos vender para zerar até dezembro");
    expect(html).toContain("Premissas");
  });

  it("renders the no-future-months card", () => {
    const html = renderToStaticMarkup(<RevenueEquilibrium data={{ ...data, future: [] }} />);

    expect(html).toContain("Sem meses futuros");
    expect(html).toContain("Dezembro é o último mês do planejamento.");
  });
});
