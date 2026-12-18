import { describe, expect, it } from "vitest";

import { appDataSchema } from "@/types";

import { EMPTY_APP_DATA, isEmptyAppData } from "./empty-data";

describe("empty app data", () => {
  it("parses with the app data schema", () => {
    const parsed = appDataSchema.safeParse(EMPTY_APP_DATA);

    expect(parsed.success).toBe(true);
  });

  it("contains no fabricated financial records", () => {
    expect(EMPTY_APP_DATA.revenue.channels).toEqual([]);
    expect(EMPTY_APP_DATA.revenue.totals).toEqual([]);
    expect(EMPTY_APP_DATA.delinquency).toEqual([]);
    expect(EMPTY_APP_DATA.expenseGroups).toEqual([]);
    expect(EMPTY_APP_DATA.budgetGroups).toEqual([]);
    expect(EMPTY_APP_DATA.indicators).toEqual([]);
    expect(EMPTY_APP_DATA.debtProjection).toBeUndefined();
    expect(EMPTY_APP_DATA.dataQuality).toEqual({
      source: [],
      importedAt: null,
      baseCutoffDate: null,
      warnings: [],
      audit: null,
    });
  });

  it("recognizes the empty placeholder", () => {
    expect(isEmptyAppData(EMPTY_APP_DATA)).toBe(true);
  });

  it("keeps metadata-only and target-only payloads out of the empty placeholder", () => {
    const candidates = [
      {
        ...EMPTY_APP_DATA,
        dataQuality: { ...EMPTY_APP_DATA.dataQuality, baseCutoffDate: "2026-01-31" },
      },
      {
        ...EMPTY_APP_DATA,
        dataQuality: { ...EMPTY_APP_DATA.dataQuality, warnings: ["Aviso de validação"] },
      },
      {
        ...EMPTY_APP_DATA,
        revenue: { ...EMPTY_APP_DATA.revenue, months: ["Janeiro" as const] },
      },
      {
        ...EMPTY_APP_DATA,
        revenue: { ...EMPTY_APP_DATA.revenue, hasTargets: true },
      },
    ];

    for (const candidate of candidates) {
      expect(isEmptyAppData(candidate)).toBe(false);
    }
  });
});
