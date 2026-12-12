import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/core/format";

import {
  BudgetInsights,
  buildBudgetInsightContent,
  type BudgetInsightItem,
} from "./budget-insights";

const insights: BudgetInsightItem[] = [
  {
    kind: "accumulated",
    level: "good",
    execution: 0.9,
    totalActual: 900,
    totalBudget: 1000,
  },
  {
    kind: "worst-pressure",
    level: "critical",
    group: "Despesas Administrativas",
    deviation: 300,
    execution: 1.5,
    monthsOver: 3,
    monthCount: 4,
    drivers: ["Categoria A", "Categoria B", "Categoria C"],
  },
  {
    kind: "latest-over",
    level: "critical",
    group: "Despesas Administrativas",
    latestMonth: "Novembro",
    latestActual: 400,
    latestBudget: 350,
    latestExecution: 1.14,
  },
  {
    kind: "financial",
    level: "good",
  },
];

describe("buildBudgetInsightContent", () => {
  it("uses the legacy accumulated and pressure wording", () => {
    expect(buildBudgetInsightContent(insights[0]).title).toBe(
      "Acumulado dentro do orçamento gerencial",
    );
    expect(buildBudgetInsightContent(insights[0]).text).toContain(`${formatCurrency(100)} abaixo`);
    expect(buildBudgetInsightContent(insights[1]).title).toBe(
      "Maior pressão: Despesas Administrativas",
    );
    expect(buildBudgetInsightContent(insights[1]).text).toContain(
      "Categoria A, Categoria B, Categoria C",
    );
    expect(buildBudgetInsightContent(insights[2]).title).toBe(
      "Novembro: atenção em Despesas Administrativas",
    );
  });

  it("falls back to the no-detail wording when there are no drivers", () => {
    const content = buildBudgetInsightContent({
      kind: "worst-pressure",
      level: "warning",
      group: "Investimento",
      deviation: 10,
      execution: 1.1,
      monthsOver: 1,
      monthCount: 2,
    });

    expect(content.text).toContain("sem detalhamento");
  });
});

describe("BudgetInsights", () => {
  it("renders the insight cards in order with their levels", () => {
    const html = renderToStaticMarkup(<BudgetInsights insights={insights} />);

    expect(html).toContain("Análise dos desvios");
    expect(html).toContain("Acumulado dentro do orçamento gerencial");
    expect(html).toContain("Maior pressão: Despesas Administrativas");
    expect(html).toContain("Novembro: atenção em Despesas Administrativas");
    expect(html).toContain("Financeiro em base comparável");
    expect(html).toContain("border-red-200");
    expect(html).toContain("border-emerald-200");
  });
});
