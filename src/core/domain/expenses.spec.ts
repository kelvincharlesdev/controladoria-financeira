import { describe, expect, it } from "vitest";

import {
  aggregateExpenses,
  buildCategoryTotals,
  buildGroupTotals,
  concentration,
  filterManagerialExpenseGroups,
  groupActualForRange,
  isFinancingCashMovement,
  isManagerialExpenseCategory,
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
    ["Juros sobre Empréstimos", "Tarifas Bancárias", "IOF", "Juros e Multas", "Juros de Emprestimos Rotativo"].forEach(
      (category) => {
        expect(isManagerialExpenseCategory({ category })).toBe(true);
      },
    );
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
