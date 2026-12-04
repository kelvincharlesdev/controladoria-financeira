import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import { parseBudgets, parseExpenses, reconcileBudgetGroups } from "./expenses";

function workbookWithSheet(name: string, rows: unknown[][]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
  return workbook;
}

const expenseRows = [
  ["Grupos", "Categorias", "Janeiro", "Fevereiro"],
  ["Administrativas", "Aluguel", 100, 0],
  ["Administrativas", "Luz", 50, 0],
  ["Administrativas", 12345, 10, 0],
  [null, null, 999, 0],
];

describe("parseExpenses", () => {
  it("reconstructs groups and ignores the sheet total row", () => {
    const result = parseExpenses(workbookWithSheet("Soma por categoria", expenseRows));

    expect(result.data?.expenseGroups).toHaveLength(2);
    expect(result.data?.budgetActualGroups).toEqual([
      {
        dre: "Administrativas",
        category: "Administrativas",
        actual: [150, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
    ]);
    expect(result.diagnostics.some((item) => item.code === "expenses-total-mismatch")).toBe(true);
  });

  it("ignores a labeled total row without counting it as invalid", () => {
    const result = parseExpenses(
      workbookWithSheet("Soma por categoria", [
        ["Grupos", "Categorias", "Janeiro", "Fevereiro"],
        ["Administrativas", "Aluguel", 100, 0],
        ["Administrativas", "Total", 999, 0],
      ]),
    );

    expect(result.data?.expenseGroups).toHaveLength(1);
    expect(result.diagnostics.some((item) => item.code === "expenses-invalid-labels")).toBe(false);
    expect(result.diagnostics.some((item) => item.code === "expenses-total-mismatch")).toBe(true);
  });

  it("counts invalid category labels as a warning", () => {
    const result = parseExpenses(workbookWithSheet("Soma por categoria", expenseRows));

    expect(
      result.diagnostics.find((item) => item.code === "expenses-invalid-labels")?.message,
    ).toBe("Soma por categoria: 1 linha(s) inválida(s) foram descartadas.");
  });
});

describe("reconcileBudgetGroups", () => {
  it("copies matched actuals and appends unbudgeted actual groups", () => {
    const reconciled = reconcileBudgetGroups(
      [
        {
          dre: "Aluguel",
          category: "Aluguel",
          actual: Array(12).fill(0),
          budget: Array(12).fill(10),
          annualBudget: 120,
          share: 0,
        },
      ],
      [
        {
          dre: "Administrativas",
          category: "Administrativas",
          actual: Array(12).fill(150),
        },
      ],
    );

    expect(reconciled).toHaveLength(2);
    expect(reconciled[0].actual).toEqual(Array(12).fill(0));
    expect(reconciled[1]).toMatchObject({
      category: "Administrativas",
      actual: Array(12).fill(150),
      budget: Array(12).fill(0),
      annualBudget: 0,
    });
  });

  it("copies actuals when budget and actual keys match after normalization", () => {
    const reconciled = reconcileBudgetGroups(
      [
        {
          dre: "Aluguel",
          category: "Aluguel",
          actual: Array(12).fill(0),
          budget: Array(12).fill(10),
          annualBudget: 120,
          share: 0,
        },
      ],
      [
        {
          dre: "Administrativas",
          category: "aluguel",
          actual: Array(12).fill(70),
        },
      ],
    );

    expect(reconciled).toHaveLength(1);
    expect(reconciled[0].actual).toEqual(Array(12).fill(70));
  });
});

describe("parseBudgets", () => {
  it("reads monthly values and the annual budget from column N", () => {
    const header = Array(14).fill(null);
    header[0] = "Categoria";
    header[1] = "Janeiro";
    const annualRow = Array(14).fill(0);
    annualRow[0] = "Aluguel";
    annualRow[1] = 10;
    annualRow[13] = 120;

    const result = parseBudgets(
      workbookWithSheet("Orçamentos", [header, annualRow, ["TOTAL", 10]]),
    );

    expect(result.data).toHaveLength(1);
    expect(result.data?.[0].budget[0]).toBe(10);
    expect(result.data?.[0].annualBudget).toBe(120);
  });
});
