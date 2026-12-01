import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";
import type { Revenue } from "@/types";

import {
  buildRevenueExpenseComparison,
  revenueChannelsForRange,
  revenueHasTargets,
  revenueTarget,
  revenueTotal,
} from "./revenue";
import { selectMonthRange } from "./month-selection";

const months = (values: number[]) => Array.from({ length: 12 }, (_, i) => values[i] ?? 0);

describe("revenue calculations", () => {
  const revenue: Revenue = {
    months: ["Janeiro", "Fevereiro"],
    channels: [
      {
        channel: "Atacado",
        months: [
          { month: "Janeiro", revenue: 100, target: 80 },
          { month: "Fevereiro", revenue: 200, target: null },
        ],
      },
      {
        channel: "Varejo",
        months: [
          { month: "Janeiro", revenue: 0, target: 0 },
          { month: "Fevereiro", revenue: 0, target: null },
        ],
      },
    ],
    totals: [
      { month: "Janeiro", revenue: 100, target: 80 },
      { month: "Fevereiro", revenue: 200, target: null },
      { month: "Março", revenue: 0, target: 0 },
    ],
    hasTargets: true,
  };

  it("reads totals and targets per month", () => {
    expect(revenueTotal(revenue, "Janeiro")).toBe(100);
    expect(revenueTotal(revenue, "Abril")).toBe(0);
    expect(revenueTarget(revenue, "Janeiro")).toBe(80);
    expect(revenueTarget(revenue, "Fevereiro")).toBeNull();
    expect(revenueTarget(revenue, "Abril")).toBeNull();
  });

  it("detects target presence from the flag or the totals", () => {
    expect(revenueHasTargets(revenue)).toBe(true);
    expect(
      revenueHasTargets({
        months: ["Janeiro"],
        channels: [],
        totals: [{ month: "Janeiro", revenue: 10, target: 25 }],
      }),
    ).toBe(true);
    expect(
      revenueHasTargets({
        months: ["Janeiro"],
        channels: [],
        totals: [{ month: "Janeiro", revenue: 10, target: null }],
      }),
    ).toBe(false);
  });

  it("aggregates channels over the selected range", () => {
    const range = selectMonthRange(MONTHS, 0, 1);

    expect(revenueChannelsForRange(revenue, range)).toEqual([
      { channel: "Atacado", revenue: 300, target: 80, difference: 220, attainment: 3.75 },
    ]);
  });

  it("builds comparison rows with ratio and efficiency", () => {
    const comparison = buildRevenueExpenseComparison({
      revenue: {
        months: ["Janeiro"],
        channels: [],
        totals: [{ month: "Janeiro", revenue: 100, target: null }],
      },
      expenseGroups: [
        { dre: "Despesas Administrativas", category: "Aluguel", actual: months([50]) },
      ],
      range: selectMonthRange(MONTHS, 0, 0),
    });

    expect(comparison.rows[0]).toMatchObject({
      month: "Janeiro",
      revenue: 100,
      hasRevenue: true,
      expense: 50,
      previousMonth: null,
      previousRevenue: 0,
      previousExpense: 0,
      revenueGrowth: null,
      expenseGrowth: null,
      ratio: 0.5,
      operationalEfficiency: 0.5,
    });
    expect(comparison.totalRevenue).toBe(100);
    expect(comparison.totalExpenseComparable).toBe(50);
    expect(comparison.ratio).toBe(0.5);
  });

  it("produces null ratios without revenue and growth from the previous month", () => {
    const range = selectMonthRange(MONTHS, 0, 1);
    const comparison = buildRevenueExpenseComparison({
      revenue: {
        months: ["Janeiro", "Fevereiro"],
        channels: [],
        totals: [
          { month: "Janeiro", revenue: 100, target: null },
          { month: "Fevereiro", revenue: 150, target: null },
        ],
      },
      expenseGroups: [
        { dre: "Despesas Administrativas", category: "Aluguel", actual: months([40, 60]) },
      ],
      range,
    });

    expect(comparison.rows[0].hasRevenue).toBe(true);
    expect(comparison.rows[1]).toMatchObject({
      revenue: 150,
      expense: 60,
      previousMonth: "Janeiro",
      previousRevenue: 100,
      previousExpense: 40,
      revenueGrowth: 0.5,
      expenseGrowth: 0.5,
      ratio: 0.4,
      operationalEfficiency: 0.6,
    });

    const noRevenue = buildRevenueExpenseComparison({
      revenue: null,
      expenseGroups: [
        { dre: "Despesas Administrativas", category: "Aluguel", actual: months([50]) },
      ],
      range: selectMonthRange(MONTHS, 0, 0),
    });

    expect(noRevenue.rows[0].ratio).toBeNull();
    expect(noRevenue.rows[0].operationalEfficiency).toBeNull();
  });
});
