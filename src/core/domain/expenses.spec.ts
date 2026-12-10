import { describe, expect, it } from "vitest";

import {
  aggregateExpenses,
  buildCategoryTotals,
  buildGroupTotals,
  concentration,
  expenseCategoryTotals,
  expenseDreOptions,
  expenseVolatility,
  filterManagerialExpenseGroups,
  groupActualForRange,
  isFinancingCashMovement,
  isManagerialExpenseCategory,
  linearTrend,
  movingAverage,
  selectedMonthValues,
} from "./expenses";
import { selectMonthRange } from "./month-selection";
import { MONTHS } from "@/types";

const months = (values: number[]) => Array.from({ length: 12 }, (_, i) => values[i] ?? 0);

const group = (dre: string, category: string, actual: number[]) => ({
  dre,
  category,
  actual: months(actual),
});

describe("managerial expense classification", () => {
  it("matches financing cash movements ignoring accents and case", () => {
    expect(isFinancingCashMovement("Empréstimos Bancários Rotativo")).toBe(true);
    expect(isFinancingCashMovement("Pagamento de Emprestimos")).toBe(true);
    expect(isFinancingCashMovement("Estorno de Antecipação de Títulos")).toBe(true);
  });

  it("keeps interest and fees as managerial expenses", () => {
    [
      "Juros sobre Empréstimos",
      "Tarifas Bancárias",
      "IOF",
      "Juros e Multas",
      "Juros de Emprestimos Rotativo",
    ].forEach((category) => {
      expect(isManagerialExpenseCategory({ category })).toBe(true);
    });
  });

  it("excludes financing movements through the filter", () => {
    const groups = [
      group("Despesas Financeiras / Bancos", "Pagamento de Empréstimos", [100]),
      group("Despesas Financeiras / Bancos", "Juros sobre Empréstimos", [10]),
    ];
    const filtered = filterManagerialExpenseGroups(groups);

    expect(filtered.map((item) => item.category)).toEqual(["Juros sobre Empréstimos"]);
  });
});

describe("expense aggregation", () => {
  it("aligns monthly aggregation to range offsets", () => {
    const range = selectMonthRange(MONTHS, 1, 2);
    const groups = [group("A", "One", [1, 2, 3]), group("A", "Two", [10, 20, 30])];

    expect(aggregateExpenses(groups, range, "actual")).toEqual([22, 33]);
    expect(selectedMonthValues(groups[0], range, "actual")).toEqual([2, 3]);
  });

  it("maps month names to calendar slots for non-prefix active lists", () => {
    const range = selectMonthRange(MONTHS.slice(1, 3), 0, 1);
    const groups = [group("A", "One", [1, 2, 3])];

    expect(aggregateExpenses(groups, range, "actual")).toEqual([2, 3]);
    expect(selectedMonthValues(groups[0], range, "actual")).toEqual([2, 3]);
  });

  it("reconstructs actual by group name and excludes financing", () => {
    const range = selectMonthRange(MONTHS, 0, 0);
    const groups = [
      group("Despesas Administrativas", "Aluguel", [50]),
      group("Despesas Administrativas", "Pagamento de Empréstimos", [999]),
      group("Despesas com Pessoal", "Salários", [70]),
    ];

    expect(groupActualForRange(groups, "Despesas Administrativas", range)).toBe(50);
  });

  it("builds ranked category and group totals", () => {
    const range = selectMonthRange(MONTHS, 0, 1);
    const groups = [
      group("A", "Alpha", [10, 10]),
      group("A", "Beta", [30, 0]),
      group("B", "Gamma", [20, 0]),
    ];

    expect(buildCategoryTotals(groups, range)).toEqual([
      { category: "Beta", total: 30 },
      { category: "Alpha", total: 20 },
      { category: "Gamma", total: 20 },
    ]);
    expect(buildGroupTotals(groups, range)).toEqual([
      { group: "A", total: 50 },
      { group: "B", total: 20 },
    ]);
  });

  it("computes concentration only with a positive total", () => {
    expect(concentration(25, 100)).toBe(0.25);
    expect(concentration(25, 0)).toBeNull();
  });
});

describe("expense page helpers", () => {
  it("derives sorted DRE options", () => {
    const groups = [
      { dre: "Despesas com Pessoal" },
      { dre: "Despesas Administrativas" },
      { dre: "Despesas com Pessoal" },
    ];

    expect(expenseDreOptions(groups)).toEqual(["Despesas Administrativas", "Despesas com Pessoal"]);
  });

  it("computes the legacy moving average", () => {
    expect(movingAverage([100, 200, 300, 400])).toEqual([100, 150, 200, 300]);
    expect(movingAverage([10, 20], 5)).toEqual([10, 15]);
  });

  it("computes the first/second-half linear trend", () => {
    expect(linearTrend([6500, 6540, 6580, 6620, 6660, 6700])).toBeCloseTo(0.0183486, 6);
    expect(linearTrend([100, 120, 140])).toBeCloseTo(0.1818182, 6);
    expect(linearTrend([100])).toBe(0);
    expect(linearTrend([])).toBe(0);
  });

  it("ranks category totals over the range", () => {
    const range = selectMonthRange(MONTHS, 0, 1);
    const groups = [
      group("A", "Alpha", [10, 10]),
      group("A", "Beta", [30, 0]),
      group("B", "Gamma", [0, 0]),
    ];

    expect(expenseCategoryTotals(groups, range)).toEqual([
      { category: "Beta", total: 30 },
      { category: "Alpha", total: 20 },
    ]);
  });

  it("finds the most volatile category", () => {
    const range = selectMonthRange(MONTHS, 0, 1);
    const groups = [group("A", "Steady", [100, 100]), group("A", "Spiky", [10, 30])];

    expect(expenseVolatility(groups, range)).toEqual({ category: "Spiky", ratio: 0.5 });
    expect(expenseVolatility([], range)).toBeNull();
    expect(expenseVolatility(groups, selectMonthRange([], 0, 0))).toBeNull();
  });
});
