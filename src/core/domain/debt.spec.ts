import { describe, expect, it } from "vitest";

import { buildManagerialMonthlySeries } from "./debt";

const months = (values: number[]) => Array.from({ length: 12 }, (_, i) => values[i] ?? 0);

const expenseGroups = [
  { dre: "Despesas Administrativas", category: "Tarifas Bancárias", actual: months([10]) },
  { dre: "Impostos e Taxas", category: "IOF", actual: months([5]) },
  { dre: "Despesas Financeiras / Bancos", category: "Juros e Multas", actual: months([7]) },
  { dre: "Despesas Financeiras / Bancos", category: "Juros sobre Empréstimos", actual: months([100]) },
  { dre: "Despesas Financeiras / Bancos", category: "Empréstimos Bancários Rotativo", actual: months([200]) },
  { dre: "Despesas Financeiras / Bancos", category: "Pagamento de Empréstimos", actual: months([300]) },
  { dre: "Despesas Financeiras / Bancos", category: "Estorno de Antecipação de Títulos", actual: months([50]) },
  { dre: "Investimento", category: "Veículos", actual: months([20]) },
];

const budgetGroups = [
  { dre: "Investimento", category: "Investimento", actual: months([]), budget: months([15]) },
];

describe("debt calculations", () => {
  const rows = buildManagerialMonthlySeries({
    revenue: {
      months: ["Janeiro"],
      channels: [],
      totals: [{ month: "Janeiro", revenue: 1000, target: null }],
    },
    expenseGroups,
    budgetGroups,
  });

  it("produces all twelve rows", () => {
    expect(rows).toHaveLength(12);
    expect(rows.map((row) => row.month)[0]).toBe("Janeiro");
    expect(rows.map((row) => row.month)[11]).toBe("Dezembro");
  });

  it("composes debt service without other financial expenses", () => {
    const january = rows[0];

    expect(january.revolvingDebt).toBe(200);
    expect(january.loanPrincipal).toBe(300);
    expect(january.loanInterest).toBe(100);
    expect(january.debtService).toBe(600);
    expect(january.totalExpenses).toBe(142);
    expect(january.investments).toBe(20);
    expect(january.investmentBudget).toBe(15);
    expect(january.generationBeforeInvestments).toBe(878);
    expect(january.generationBeforeDebt).toBe(978);
    expect(january.debtPressure).toBe(0.6);
    expect(january.debtCoverage).toBe(978 / 600);
  });

  it("keeps null generation and ratios without revenue", () => {
    const february = rows[1];

    expect(february.totalExpenses).toBe(0);
    expect(february.debtService).toBe(0);
    expect(february.generationBeforeInvestments).toBeNull();
    expect(february.generationBeforeDebt).toBeNull();
    expect(february.debtPressure).toBeNull();
    expect(february.debtCoverage).toBeNull();
  });
});
