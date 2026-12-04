import { describe, expect, it } from "vitest";

import { importWorkbooks } from "@/core/import";
import type { ImportedData, ImportOptions, MonthName } from "@/types";

import { expectDeepClose, loadSyntheticGolden } from "./helpers/golden";
import { buildSyntheticWorkbook, workbookBytes } from "./helpers/import-workbook";

interface ImportGolden {
  input: { name: string };
  options: ImportOptions;
  expected: {
    activeMonths: MonthName[];
    expenseGroups: ImportedData["expenseGroups"];
    budgetActualGroups: ImportedData["budgetActualGroups"];
    budgetGroups: ImportedData["budgetGroups"];
    delinquency: ImportedData["delinquency"];
    indicators: ImportedData["indicators"];
    revenue: ImportedData["revenue"];
    debtProjection: ImportedData["debtProjection"];
    dataQuality: ImportedData["dataQuality"];
    warnings: string[];
  };
}

function snapshot(data: ImportedData, warnings: string[]) {
  return {
    activeMonths: data.activeMonths,
    expenseGroups: data.expenseGroups,
    budgetActualGroups: data.budgetActualGroups,
    budgetGroups: data.budgetGroups,
    delinquency: data.delinquency,
    indicators: data.indicators,
    revenue: data.revenue,
    debtProjection: data.debtProjection,
    dataQuality: data.dataQuality,
    warnings,
  };
}

describe("import parity", () => {
  it("matches the synthetic golden", () => {
    const golden = loadSyntheticGolden<ImportGolden>("import.synthetic.json");
    const result = importWorkbooks(
      [{ name: golden.input.name, data: workbookBytes(buildSyntheticWorkbook()) }],
      golden.options,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expectDeepClose(
      snapshot(
        result.data,
        result.warnings.map((warning) => warning.message),
      ),
      golden.expected,
    );
  });
});
