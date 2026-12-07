import { describe, expect, it } from "vitest";

import type { ImportedData } from "@/types";

import {
  SYNTHETIC_IMPORT_FILE,
  SYNTHETIC_IMPORT_OPTIONS,
  buildIncompleteWorkbook,
  buildSyntheticWorkbook,
  workbookBytes,
} from "../../../tests/helpers/import-workbook";

import { buildImportOptions, importAppData, localIsoDate, toAppData } from "./import";

function input(workbook: ReturnType<typeof buildSyntheticWorkbook>) {
  return [{ name: SYNTHETIC_IMPORT_FILE, data: workbookBytes(workbook) }];
}

describe("importAppData", () => {
  it("maps a successful import to AppData without import-only fields", () => {
    const result = importAppData(input(buildSyntheticWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data).not.toHaveProperty("budgetActualGroups");
    expect(result.data).not.toHaveProperty("activeMonths");
    expect(result.activeMonths).toEqual(["Janeiro", "Fevereiro"]);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.data.dataQuality.source).toEqual([SYNTHETIC_IMPORT_FILE]);
  });

  it("returns errors and no data when the import fails", () => {
    const result = importAppData(input(buildIncompleteWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.errors.length).toBeGreaterThan(0);
    expect(result).not.toHaveProperty("data");
  });

  it("rejects a payload that does not satisfy the AppData contract", () => {
    const result = importAppData(input(buildSyntheticWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
      now: "",
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.code).toBe("invalid-options");
  });

  it("returns null when the imported payload fails the AppData schema", () => {
    expect(toAppData({} as unknown as ImportedData)).toBeNull();
  });
});

describe("import options helpers", () => {
  it("formats the local calendar date", () => {
    expect(localIsoDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });

  it("injects now and today without a cutoff", () => {
    const options = buildImportOptions(new Date("2026-02-01T12:00:00.000Z"));

    expect(options.now).toBe("2026-02-01T12:00:00.000Z");
    expect(options.today).toBe("2026-02-01");
    expect(options.cutoff).toBeUndefined();
  });
});
