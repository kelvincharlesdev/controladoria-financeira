import { describe, expect, it } from "vitest";

import {
  importDataQualitySchema,
  importedDataSchema,
  importOptionsSchema,
  parsedImportDataSchema,
  parsedRevenueSchema,
  parserDiagnosticSchema,
} from "./import";

const months = (value: number) => Array.from({ length: 12 }, () => value);

const revenue = {
  months: ["Janeiro"],
  channels: [
    {
      channel: "Atacado",
      months: [{ month: "Janeiro", revenue: 100, target: 80 }],
    },
  ],
  totals: [{ month: "Janeiro", revenue: 100, target: 80 }],
  hasTargets: true,
  sourceLayout: "monthly-matrix-with-goals-v2",
  reconciliation: [{ month: "Janeiro", channelsTotal: 100, total: 100, difference: 0 }],
  targetReconciliation: [{ month: "Janeiro", mappedTarget: 80, totalTarget: 80, difference: 0 }],
  targetMapping: [{ channel: "Atacado", sourceRows: ["Atacado"] }],
};

const parsedData = {
  revenue,
  delinquency: [
    {
      month: "Janeiro",
      creditors: [{ name: "Credor A", deposited: 1000, returned: 20 }],
    },
  ],
  expenseGroups: [{ dre: "Administrativas", category: "Aluguel", actual: months(10) }],
  budgetGroups: [
    {
      dre: "Administrativas",
      category: "Aluguel",
      actual: months(0),
      budget: months(5),
      annualBudget: 60,
      share: 0,
    },
  ],
  budgetActualGroups: [{ dre: "Administrativas", category: "Administrativas", actual: months(10) }],
  indicators: [
    {
      id: "current",
      name: "Liquidez Corrente",
      min: 2.5,
      max: 3.2,
      formula: "Ativo Circulante / Passivo Circulante",
      values: months(2.6),
      history: [{ date: "2026-01-31T00:00:00.000Z", value: 2.6 }],
    },
  ],
};

const dataQuality = {
  source: ["workbook.xlsx"],
  importedAt: "2026-02-01T12:00:00.000Z",
  baseCutoffDate: "2026-01-15",
  warnings: [],
  audit: {
    expenseSource: "Soma por categoria",
    expenseRows: 1,
    budgetRows: 1,
    budgetStructure: "Grupo Omie",
    revenueMonths: ["Janeiro"],
    revenueChannels: ["Atacado"],
    indicatorLastDate: "2026-01-31",
    revenueLayout: "monthly-matrix-with-goals-v2",
  },
};

describe("import contracts", () => {
  it("parses a valid parsed revenue payload", () => {
    expect(parsedRevenueSchema.safeParse(revenue).success).toBe(true);
  });

  it("parses valid merged data", () => {
    expect(parsedImportDataSchema.safeParse(parsedData).success).toBe(true);
  });

  it("parses valid imported data with quality metadata", () => {
    const result = importedDataSchema.safeParse({
      ...parsedData,
      activeMonths: ["Janeiro"],
      dataQuality,
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing required merged fields", () => {
    const withoutRevenue: Record<string, unknown> = { ...parsedData };
    delete withoutRevenue.revenue;

    expect(parsedImportDataSchema.safeParse(withoutRevenue).success).toBe(false);
  });

  it("rejects invalid quality metadata", () => {
    expect(importDataQualitySchema.safeParse({ ...dataQuality, importedAt: "" }).success).toBe(
      false,
    );
    expect(importDataQualitySchema.safeParse({ ...dataQuality, importedAt: null }).success).toBe(
      false,
    );
    expect(importDataQualitySchema.safeParse({ ...dataQuality, audit: null }).success).toBe(false);
  });

  it("accepts import options with optional today and cutoff", () => {
    expect(importOptionsSchema.safeParse({ now: "2026-02-01T12:00:00.000Z" }).success).toBe(true);
    expect(
      importOptionsSchema.safeParse({
        now: "2026-02-01T12:00:00.000Z",
        today: "2026-02-01",
        cutoff: "2026-01-15",
      }).success,
    ).toBe(true);
  });

  it("requires a severity on parser diagnostics", () => {
    expect(
      parserDiagnosticSchema.safeParse({
        code: "missing-sheet",
        message: "Aba ausente.",
        severity: "warning",
      }).success,
    ).toBe(true);

    expect(
      parserDiagnosticSchema.safeParse({
        code: "missing-sheet",
        message: "Aba ausente.",
      }).success,
    ).toBe(false);
  });
});
