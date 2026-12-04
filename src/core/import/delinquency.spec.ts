import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import { parseDelinquency } from "./delinquency";

function workbookFrom(rows: unknown[][]): XLSX.WorkBook {
  return workbookWithSheet("% de Inadimpencias", rows);
}

function workbookWithSheet(name: string, rows: unknown[][]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
  return workbook;
}

const creditorHeader = ["Credor", "Depositado", "Devolvido"];

describe("parseDelinquency", () => {
  it("parses a month block with object creditors", () => {
    const workbook = workbookFrom([
      ["Janeiro"],
      creditorHeader,
      ["Credor A", 1000, 20],
      ["Credor B", 500, 0],
      ["Total", 1500, 20],
    ]);

    const result = parseDelinquency(workbook);

    expect(result.diagnostics).toEqual([]);
    expect(result.data).toEqual([
      {
        month: "Janeiro",
        creditors: [
          { name: "Credor A", deposited: 1000, returned: 20 },
          { name: "Credor B", deposited: 500, returned: 0 },
        ],
      },
    ]);
  });

  it("keeps the first block when a month repeats", () => {
    const workbook = workbookFrom([
      ["Janeiro"],
      creditorHeader,
      ["Credor A", 1000, 20],
      ["Total", 1000, 20],
      ["Janeiro"],
      creditorHeader,
      ["Credor B", 999, 0],
      ["Total", 999, 0],
    ]);

    const result = parseDelinquency(workbook);

    expect(result.data?.[0].creditors).toEqual([
      { name: "Credor A", deposited: 1000, returned: 20 },
    ]);
  });

  it("skips zero-movement creditor rows", () => {
    const workbook = workbookFrom([
      ["Janeiro"],
      creditorHeader,
      ["Credor A", 0, 0],
      ["Credor B", 10, 0],
      ["Total", 10, 0],
    ]);

    const result = parseDelinquency(workbook);

    expect(result.data?.[0].creditors).toEqual([{ name: "Credor B", deposited: 10, returned: 0 }]);
  });

  it("skips MEDIA rows and stops at any total label", () => {
    const workbook = workbookFrom([
      ["Janeiro"],
      creditorHeader,
      ["Credor A", 100, 10],
      ["MEDIA", 75, 5],
      ["Credor B", 50, 0],
      ["Total Geral", 150, 10],
      ["Credor Depois do Total", 999, 999],
    ]);

    const result = parseDelinquency(workbook);

    expect(result.data?.[0].creditors.map((item) => item.name)).toEqual(["Credor A", "Credor B"]);
    expect(result.diagnostics.some((item) => item.severity === "error")).toBe(false);
  });

  it("prefers GERAL 2026 when both sheets exist", () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([
        ["Janeiro"],
        creditorHeader,
        ["Credor Geral", 10, 0],
        ["Total", 10, 0],
      ]),
      "GERAL 2026",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([
        ["Janeiro"],
        creditorHeader,
        ["Credor Inadimplencia", 20, 0],
        ["Total", 20, 0],
      ]),
      "% de Inadimpencias",
    );

    const result = parseDelinquency(workbook);

    expect(result.data?.[0].creditors[0]?.name).toBe("Credor Geral");
  });

  it("warns when the sheet is missing", () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["x"]]), "Outra");

    const result = parseDelinquency(workbook);

    expect(result.data).toBeNull();
    expect(result.diagnostics).toEqual([
      {
        code: "delinquency-sheet-missing",
        message: "Aba % de Inadimpencias não encontrada.",
        severity: "warning",
      },
    ]);
  });
});
