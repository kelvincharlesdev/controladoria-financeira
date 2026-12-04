import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import { parseIndicators } from "./indicators";

function workbookFrom(rows: unknown[][]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Indicadores");
  return workbook;
}

describe("parseIndicators", () => {
  it("matches definitions and skips future or out-of-year measurements", () => {
    const workbook = workbookFrom([
      [
        "Indicador",
        new Date(2026, 0, 31),
        new Date(2026, 1, 28),
        new Date(2026, 2, 31),
        new Date(2025, 11, 31),
      ],
      ["Liquidez Corrente", 2.1, 2.2, 2.3, 9.9],
    ]);

    const result = parseIndicators(workbook, "2026-03-15");
    const indicator = result.data?.[0];

    expect(result.diagnostics).toEqual([]);
    expect(indicator?.id).toBe("current");
    expect(indicator?.values[0]).toBe(2.1);
    expect(indicator?.values[1]).toBe(2.2);
    expect(indicator?.values[2]).toBeNull();
    expect(indicator?.history).toHaveLength(2);
  });

  it("warns when no measurement is valid", () => {
    const result = parseIndicators(
      workbookFrom([["Indicador", new Date(2025, 0, 31)], ["Liquidez Corrente", 2.1]]),
      "2026-03-15",
    );

    expect(result.data).toEqual([]);
    expect(result.diagnostics[0]?.code).toBe("indicators-empty");
  });
});
