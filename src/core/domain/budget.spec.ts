import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";

import {
  budgetCutoffDate,
  budgetDaysInMonth,
  buildBudgetSeries,
  effectiveBudgetForGroup,
  projectBudget,
} from "./budget";
import { selectMonthRange } from "./month-selection";

const months = (values: number[]) => Array.from({ length: 12 }, (_, i) => values[i] ?? 0);

const budgetGroup = {
  dre: "Grupo A",
  category: "Grupo A",
  actual: months([]),
  budget: months([100, 100]),
};

const expenseGroups = [
  { dre: "Grupo A", category: "Item A", actual: months([40, 60]) },
];

describe("budget calculations", () => {
  it("builds actual and budget series from groups", () => {
    const series = buildBudgetSeries({
      budgetGroups: [budgetGroup],
      expenseGroups,
      range: selectMonthRange(MONTHS, 0, 1),
    });

    expect(series.actualMonthly).toEqual([40, 60]);
    expect(series.budgetMonthly).toEqual([100, 100]);
    expect(series.totalActual).toBe(100);
    expect(series.totalBudget).toBe(200);
    expect(series.deviation).toBe(-100);
    expect(series.execution).toBe(0.5);
    expect(series.latestActual).toBe(60);
    expect(series.latestBudget).toBe(100);
    expect(series.latestDeviation).toBe(-0.4);
  });

  it("maps budget months to calendar slots for non-prefix active lists", () => {
    const series = buildBudgetSeries({
      budgetGroups: [{ ...budgetGroup, budget: months([0, 100, 100]) }],
      expenseGroups: [{ dre: "Grupo A", category: "Item A", actual: months([0, 40, 60]) }],
      range: selectMonthRange(MONTHS.slice(1, 3), 0, 1),
    });

    expect(series.actualMonthly).toEqual([40, 60]);
    expect(series.budgetMonthly).toEqual([100, 100]);
  });

  it("clamps negative budget slots", () => {
    expect(effectiveBudgetForGroup({ ...budgetGroup, budget: months([-50]) }, 0)).toBe(0);
  });

  it("projects by the observed pace", () => {
    const projection = projectBudget({
      actual: 40,
      budget: 100,
      elapsedDays: 10,
      daysInMonth: 30,
      closedMonthly: [],
    });

    expect(projection.dailyPace).toBe(4);
    expect(projection.projected).toBe(120);
    expect(projection.projectedDeviation).toBe(20);
    expect(projection.projectedExecution).toBe(1.2);
    expect(projection.remainingBudget).toBe(60);
    expect(projection.remainingDays).toBe(20);
    expect(projection.allowedDaily).toBe(3);
    expect(projection.paceAdjustment).toBe(-0.25);
  });

  it("falls back to the closed-month average without movement", () => {
    const projection = projectBudget({
      actual: 0,
      budget: 100,
      elapsedDays: 10,
      daysInMonth: 30,
      closedMonthly: [50, 0, 70],
    });

    expect(projection.dailyPace).toBeNull();
    expect(projection.historicalExpenseAverage).toBe(60);
    expect(projection.projected).toBe(60);
  });

  it("resolves cutoff dates from explicit, indicator, and month-end sources", () => {
    const today = new Date(2026, 0, 15);

    expect(
      budgetCutoffDate({ monthIndex: 0, today, baseCutoffDate: "2026-01-10" }).getDate(),
    ).toBe(10);

    expect(
      budgetCutoffDate({
        monthIndex: 0,
        today,
        indicatorDates: [new Date(2026, 0, 12), new Date(2026, 0, 8)],
      }).getDate(),
    ).toBe(12);

    expect(budgetCutoffDate({ monthIndex: 0, today: new Date(2026, 1, 1) }).getDate()).toBe(31);
    expect(budgetDaysInMonth(1)).toBe(28);
  });
});
