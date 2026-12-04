import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import { parseDebt } from "./debt";

function workbookFrom(rows: unknown[][]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(rows),
    "Gestão de Endividamento",
  );
  return workbook;
}

describe("parseDebt", () => {
  it("parses a five-institution layout", () => {
    const result = parseDebt(
      workbookFrom([
        ["Data", "Santander", "Itaú", "Bradesco", "BB", "Caixa", "Total"],
        ["01/2026", 1, 2, 3, 4, 5, 15],
      ]),
    );

    expect(result.diagnostics).toEqual([]);
    expect(result.data).toEqual({
      institutions: ["Santander", "Itaú", "Bradesco", "BB", "Caixa"],
      months: [{ month: "2026-01", values: [1, 2, 3, 4, 5], total: 15 }],
    });
  });

  it("parses the legacy six-institution layout", () => {
    const result = parseDebt(
      workbookFrom([
        ["Data", "Santander", "A", "B", "C", "D", "E", "Total"],
        ["02/2026", 1, 1, 1, 1, 1, 1, 6],
      ]),
    );

    expect(result.data?.institutions).toHaveLength(6);
    expect(result.data?.months[0].month).toBe("2026-02");
  });

  it("rejects an inconsistent total", () => {
    const result = parseDebt(
      workbookFrom([
        ["Data", "Santander", "Itaú", "Total"],
        ["01/2026", 1, 2, 100],
      ]),
    );

    expect(result.data).toBeNull();
    expect(result.diagnostics[0]?.code).toBe("debt-total-mismatch");
  });

  it("rejects a missing Santander header", () => {
    const result = parseDebt(workbookFrom([["Data", "Itaú", "Total"], ["01/2026", 1, 1]]));

    expect(result.data).toBeNull();
    expect(result.diagnostics[0]?.code).toBe("debt-header-missing");
  });
});
