import { describe, expect, it } from "vitest";

import { appDataSchema } from "./app-data";

const twelve = (value: number) => Array.from({ length: 12 }, () => value);

function validPayload() {
  return {
    revenue: {
      months: ["Janeiro"],
      channels: [
        {
          channel: "Canal Sintético",
          months: [{ month: "Janeiro", revenue: 1000, target: 900 }],
        },
      ],
      totals: [{ month: "Janeiro", revenue: 1000, target: 900 }],
      hasTargets: true,
    },
    delinquency: [
      {
        month: "Janeiro",
        creditors: [{ name: "Credor Sintético", deposited: 100, returned: 2 }],
      },
    ],
    expenseGroups: [
      {
        dre: "Despesas Administrativas",
        category: "Aluguel",
        actual: twelve(10),
      },
    ],
    budgetGroups: [
      {
        dre: "Despesas Administrativas",
        category: "Despesas Administrativas",
        actual: twelve(10),
        budget: twelve(12),
      },
    ],
    indicators: [
      {
        id: "current-liquidity",
        name: "Liquidez Corrente",
        min: 1,
        max: 3,
        formula: "ativo circulante / passivo circulante",
        values: twelve(2),
        history: [{ date: "2026-01-01", value: 2 }],
      },
    ],
    dataQuality: {
      source: ["base-sintetica.xlsx"],
      importedAt: "2026-01-01T00:00:00.000Z",
      baseCutoffDate: "2026-01-01",
      warnings: [],
      audit: {
        expenseSource: "synthetic",
        expenseRows: 1,
        budgetRows: 1,
        budgetStructure: "Grupo Omie",
        revenueMonths: ["Janeiro"],
        revenueChannels: ["Canal Sintético"],
        indicatorLastDate: "2026-01-01",
        revenueLayout: "monthly-matrix-with-goals-v2",
      },
    },
  };
}

describe("appDataSchema", () => {
  it("parses a valid AppData payload", () => {
    const parsed = appDataSchema.safeParse(validPayload());

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.revenue.totals[0]?.revenue).toBe(1000);
      expect(parsed.data.expenseGroups[0]?.actual).toHaveLength(12);
    }
  });

  it("accepts an optional debt projection", () => {
    const parsed = appDataSchema.safeParse({
      ...validPayload(),
      debtProjection: {
        institutions: ["Instituição Sintética"],
        months: [
          {
            month: "2026-01",
            values: [100],
            total: 100,
          },
        ],
      },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.debtProjection?.institutions).toEqual(["Instituição Sintética"]);
    }
  });

  it("rejects month-indexed arrays without exactly twelve slots", () => {
    const expensePayload = validPayload();
    expensePayload.expenseGroups[0].actual = [1, 2, 3];
    expect(appDataSchema.safeParse(expensePayload).success).toBe(false);

    const budgetPayload = validPayload();
    budgetPayload.budgetGroups[0].budget = [1, 2, 3];
    expect(appDataSchema.safeParse(budgetPayload).success).toBe(false);

    const indicatorPayload = validPayload();
    indicatorPayload.indicators[0].values = [1, 2];
    expect(appDataSchema.safeParse(indicatorPayload).success).toBe(false);
  });

  it("rejects a missing data quality block", () => {
    const payload = validPayload() as Record<string, unknown>;
    delete payload.dataQuality;

    expect(appDataSchema.safeParse(payload).success).toBe(false);
  });

  it("strips unknown keys", () => {
    const parsed = appDataSchema.safeParse({
      ...validPayload(),
      unexpected: "ignored",
      revenue: { ...validPayload().revenue, sourceLayout: "legacy" },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).not.toHaveProperty("unexpected");
      expect(parsed.data.revenue).not.toHaveProperty("sourceLayout");
    }
  });
});
