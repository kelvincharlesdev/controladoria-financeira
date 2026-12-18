import { describe, expect, it } from "vitest";

import { filterManagerialExpenseGroups } from "./expenses";
import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { MONTHS } from "@/types";
import type { Revenue } from "@/types";

import {
  buildRevenueChannelRows,
  buildRevenueEquilibrium,
  buildRevenueExpenseComparison,
  revenueChannelsForRange,
  revenueCompareHighlights,
  revenueCompareInsights,
  revenueComparePill,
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

describe("revenue page helpers", () => {
  const seedRange = selectMonthRange(MONTHS, 0, 5);

  it("builds revenue channel rows with shares sorted by revenue", () => {
    const revenue: Revenue = {
      months: ["Janeiro"],
      channels: [
        { channel: "Small", months: [{ month: "Janeiro", revenue: 100, target: null }] },
        { channel: "Large", months: [{ month: "Janeiro", revenue: 300, target: null }] },
      ],
      totals: [{ month: "Janeiro", revenue: 400, target: null }],
    };

    expect(buildRevenueChannelRows(revenue, selectMonthRange(MONTHS, 0, 0))).toEqual([
      {
        channel: "Large",
        revenue: 300,
        target: null,
        difference: null,
        attainment: null,
        share: 0.75,
      },
      {
        channel: "Small",
        revenue: 100,
        target: null,
        difference: null,
        attainment: null,
        share: 0.25,
      },
    ]);
  });

  it("projects the seed comparison highlights", () => {
    const comparison = buildRevenueExpenseComparison({
      revenue: DEMO_DATA.revenue,
      expenseGroups: DEMO_DATA.expenseGroups,
      range: seedRange,
    });
    const highlights = revenueCompareHighlights({
      rows: comparison.rows,
      filteredGroups: filterManagerialExpenseGroups(DEMO_DATA.expenseGroups, "all"),
      range: seedRange,
    });

    expect(highlights.latestResult).toBe(8300);
    expect(highlights.latestComparableMonth).toBe("Junho");
    expect(highlights.topCategory).toEqual({ category: "Salários", total: 30150 });
    expect(highlights.categoryConcentration).toBeCloseTo(30150 / 39600, 6);
    expect(highlights.expenseEvolution).toBeCloseTo(40 / 6660, 6);
    expect(highlights.expenseEvolutionMonth).toBe("Junho");
    expect(highlights.expenseEvolutionPreviousMonth).toBe("Maio");
    expect(highlights.latestEfficiency).toBeCloseTo(1 - 6700 / 15000, 6);
    expect(highlights.previousComparableMonth).toBe("Maio");
    expect(highlights.efficiencyDeltaPp).toBeCloseTo(2.9047, 3);
  });

  it("orders the seed comparison insights", () => {
    const comparison = buildRevenueExpenseComparison({
      revenue: DEMO_DATA.revenue,
      expenseGroups: DEMO_DATA.expenseGroups,
      range: seedRange,
    });
    const insights = revenueCompareInsights({
      rows: comparison.rows,
      comparableRows: comparison.comparableRows,
      totalRevenue: comparison.totalRevenue,
      revenue: DEMO_DATA.revenue,
    });

    expect(insights.map((item) => item.kind)).toEqual([
      "accumulated",
      "latest",
      "lowest",
      "target",
    ]);
    expect(insights.map((item) => item.level)).toEqual(["good", "good", "warning", "good"]);
    expect(insights[2].month).toBe("Janeiro");
  });

  it("adds pending months without revenue", () => {
    const revenue: Revenue = {
      months: ["Janeiro"],
      channels: [],
      totals: [{ month: "Janeiro", revenue: 100, target: null }],
    };
    const comparison = buildRevenueExpenseComparison({
      revenue,
      expenseGroups: [
        { dre: "Despesas Administrativas", category: "Aluguel", actual: months([50, 60]) },
      ],
      range: selectMonthRange(MONTHS, 0, 1),
    });
    const insights = revenueCompareInsights({
      rows: comparison.rows,
      comparableRows: comparison.comparableRows,
      totalRevenue: comparison.totalRevenue,
      revenue,
    });

    expect(insights.at(-1)).toMatchObject({ kind: "pending", pendingMonths: ["Fevereiro"] });
  });

  it("selects the legacy pill branches", () => {
    const comparison = buildRevenueExpenseComparison({
      revenue: DEMO_DATA.revenue,
      expenseGroups: DEMO_DATA.expenseGroups,
      range: seedRange,
    });
    const base = {
      rows: comparison.rows,
      comparableRows: comparison.comparableRows,
      totalRevenue: comparison.totalRevenue,
    };

    expect(revenueComparePill({ ...base, latestPartialLabel: "Junho" })).toEqual({
      level: "good",
      kind: "positive",
    });
    expect(
      revenueComparePill({ ...base, latestPartialLabel: "Junho · parcial até 17/06" }),
    ).toEqual({ level: "warning", kind: "partial", partialLabel: "Junho · parcial até 17/06" });

    const noRevenue = buildRevenueExpenseComparison({
      revenue: {
        months: ["Janeiro"],
        channels: [],
        totals: [{ month: "Janeiro", revenue: 100, target: null }],
      },
      expenseGroups: [
        { dre: "Despesas Administrativas", category: "Aluguel", actual: months([50, 60]) },
      ],
      range: selectMonthRange(MONTHS, 0, 1),
    });

    expect(
      revenueComparePill({
        rows: noRevenue.rows,
        comparableRows: noRevenue.comparableRows,
        totalRevenue: noRevenue.totalRevenue,
        latestPartialLabel: "Fevereiro",
      }),
    ).toEqual({ level: "warning", kind: "awaiting", month: "Fevereiro" });

    expect(
      revenueComparePill({
        rows: [],
        comparableRows: [],
        totalRevenue: 0,
        latestPartialLabel: "",
      }),
    ).toEqual({ level: "warning", kind: "unavailable" });
  });

  it("projects equilibrium with pace when there is no history", () => {
    const equilibrium = buildRevenueEquilibrium({
      revenue: DEMO_DATA.revenue,
      expenseGroups: DEMO_DATA.expenseGroups,
      budgetGroups: DEMO_DATA.budgetGroups,
      asOf: "2026-01-01",
    });

    expect(equilibrium.currentMonth).toBe("Janeiro");
    expect(equilibrium.currentIndex).toBe(0);
    expect(equilibrium.realized).toBe(10000);
    expect(equilibrium.forecast).toBe(310000);
    expect(equilibrium.target).toBe(9000);
    expect(equilibrium.budget).toBe(6600);
    expect(equilibrium.budgetGap).toBe(301000);
    expect(equilibrium.historicalLabel).toBe("Histórico insuficiente");
    expect(equilibrium.future).toHaveLength(11);
    expect(equilibrium.future[0]).toMatchObject({
      month: "Fevereiro",
      forecast: 310000,
      required: 6640,
    });
    expect(equilibrium.daily.labels).toHaveLength(31);
    expect(equilibrium.daily.actual?.[0]).toBe(10000);
    expect(equilibrium.daily.actual?.[1]).toBeNull();
    expect(equilibrium.targetReading).toContain("supera a meta orçamentária");
    expect(equilibrium.futureSummary).toContain("Fevereiro: vender");
  });

  it("handles a missing base for the equilibrium projection", () => {
    const equilibrium = buildRevenueEquilibrium({
      revenue: null,
      expenseGroups: DEMO_DATA.expenseGroups,
      budgetGroups: DEMO_DATA.budgetGroups,
      asOf: "2026-01-01",
    });

    expect(equilibrium.forecast).toBeNull();
    expect(equilibrium.target).toBeNull();
    expect(equilibrium.projectedResult).toBeNull();
    expect(equilibrium.historicalLabel).toBe("Histórico insuficiente");
    expect(equilibrium.future[0].required).toBeNull();
  });

  it("distributes the projected deficit across later months", () => {
    const equilibrium = buildRevenueEquilibrium({
      revenue: {
        months: ["Janeiro", "Fevereiro"],
        channels: [],
        totals: [
          { month: "Janeiro", revenue: 1000, target: null },
          { month: "Fevereiro", revenue: 1000, target: null },
        ],
      },
      expenseGroups: [
        {
          dre: "Despesas Administrativas",
          category: "Aluguel",
          actual: months([5000, 5000]),
        },
      ],
      budgetGroups: [
        {
          dre: "Despesas Administrativas",
          category: "Aluguel",
          actual: months([5000, 5000]),
          budget: months([0, 0, 3000]),
        },
      ],
      asOf: "2026-03-15",
    });

    expect(equilibrium.currentMonth).toBe("Março");
    expect(equilibrium.elapsedDays).toBe(15);
    expect(equilibrium.forecast).toBe(1000);
    expect(equilibrium.requiredRevenue).toBeCloseTo(3800, 6);
    expect(equilibrium.projectedResult).toBe(-10000);
    expect(equilibrium.projectedDeficit).toBe(10000);
    expect(equilibrium.future[0].required).toBeCloseTo(10000 / 9, 6);
    expect(equilibrium.future[1].required).toBeCloseTo(9000 / 8, 6);
  });

  it("handles December with no future months", () => {
    const equilibrium = buildRevenueEquilibrium({
      revenue: DEMO_DATA.revenue,
      expenseGroups: DEMO_DATA.expenseGroups,
      budgetGroups: DEMO_DATA.budgetGroups,
      asOf: "2026-12-15",
    });

    expect(equilibrium.currentMonth).toBe("Dezembro");
    expect(equilibrium.future).toHaveLength(0);
    expect(equilibrium.futureSummary).toBe("Não há meses posteriores no ano.");
  });
});
