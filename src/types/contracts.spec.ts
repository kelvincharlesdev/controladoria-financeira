import { describe, expect, it } from "vitest";

import {
  budgetGroupSchema,
  debtProjectionSchema,
  delinquencySchema,
  expenseGroupSchema,
  indicatorSchema,
  monthlyArraySchema,
  revenueSchema,
} from "./index";

const months = (value: number) => Array.from({ length: 12 }, () => value);

describe("domain contracts", () => {
  it("parses valid revenue with totals and channels", () => {
    const parsed = revenueSchema.safeParse({
      months: ["Janeiro"],
      channels: [
        {
          channel: "Atacado",
          months: [{ month: "Janeiro", revenue: 100, target: 80 }],
        },
      ],
      totals: [{ month: "Janeiro", revenue: 100, target: 80 }],
      hasTargets: true,
    });

    expect(parsed.success).toBe(true);
  });

  it("parses delinquency creditors as objects", () => {
    const parsed = delinquencySchema.safeParse([
      {
        month: "Janeiro",
        creditors: [{ name: "Credor A", deposited: 1000, returned: 20 }],
      },
    ]);

    expect(parsed.success).toBe(true);
  });

  it("rejects positional delinquency creditors", () => {
    const parsed = delinquencySchema.safeParse([
      { month: "Janeiro", creditors: [["Credor A", 1000, 20]] },
    ]);

    expect(parsed.success).toBe(false);
  });

  it("parses valid expense, budget, indicator, and debt entities", () => {
    expect(
      expenseGroupSchema.safeParse({
        dre: "Despesas Administrativas",
        category: "Aluguel",
        actual: months(10),
      }).success,
    ).toBe(true);

    expect(
      budgetGroupSchema.safeParse({
        dre: "Despesas Administrativas",
        category: "Despesas Administrativas",
        actual: months(10),
        budget: months(20),
      }).success,
    ).toBe(true);

    expect(
      indicatorSchema.safeParse({
        id: "current",
        name: "Liquidez Corrente",
        min: 2.5,
        max: 3.2,
        formula: "Ativo Circulante / Passivo Circulante",
        values: Array.from({ length: 12 }, () => null),
        history: [{ date: "2026-01-01T03:00:00.000Z", value: 4.2 }],
      }).success,
    ).toBe(true);

    expect(
      indicatorSchema.safeParse({
        id: "current",
        name: "Liquidez Corrente",
        min: 2.5,
        max: 3.2,
        formula: "Ativo Circulante / Passivo Circulante",
        values: Array.from({ length: 12 }, () => null),
        history: [
          { date: "2026-01-01T03:00:00.000Z", value: null },
          { date: "2026-02-01T03:00:00.000Z", value: 4.2 },
        ],
      }).success,
    ).toBe(true);

    expect(
      debtProjectionSchema.safeParse({
        institutions: ["Santander"],
        months: [{ month: "2026-01", values: [100], total: 100 }],
      }).success,
    ).toBe(true);
  });

  it("rejects month arrays that are not twelve slots", () => {
    expect(monthlyArraySchema.safeParse(months(1).slice(0, 11)).success).toBe(false);
    expect(monthlyArraySchema.safeParse([...months(1), 1]).success).toBe(false);

    expect(
      expenseGroupSchema.safeParse({
        dre: "Despesas Administrativas",
        category: "Aluguel",
        actual: months(10).slice(0, 11),
      }).success,
    ).toBe(false);

    expect(
      budgetGroupSchema.safeParse({
        dre: "Despesas Administrativas",
        category: "Despesas Administrativas",
        actual: months(10),
        budget: months(20).slice(0, 11),
      }).success,
    ).toBe(false);

    expect(
      indicatorSchema.safeParse({
        id: "current",
        name: "Liquidez Corrente",
        min: 2.5,
        max: 3.2,
        formula: "Ativo Circulante / Passivo Circulante",
        values: Array.from({ length: 11 }, () => null),
        history: [],
      }).success,
    ).toBe(false);
  });

  it("rejects non-finite numbers", () => {
    expect(
      expenseGroupSchema.safeParse({
        dre: "Despesas Administrativas",
        category: "Aluguel",
        actual: [...months(10).slice(1), Number.POSITIVE_INFINITY],
      }).success,
    ).toBe(false);

    expect(
      revenueSchema.safeParse({
        months: ["Janeiro"],
        channels: [],
        totals: [{ month: "Janeiro", revenue: Number.NaN, target: null }],
      }).success,
    ).toBe(false);
  });
});
