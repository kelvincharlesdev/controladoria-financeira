import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";

import {
  budgetActionPriorities,
  budgetCutoffDate,
  budgetDaysInMonth,
  budgetDeviationInsights,
  buildBudgetCurveGroups,
  buildBudgetGroupMetrics,
  buildBudgetProjection,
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

const expenseGroups = [{ dre: "Grupo A", category: "Item A", actual: months([40, 60]) }];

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

    expect(budgetCutoffDate({ monthIndex: 0, today, baseCutoffDate: "2026-01-10" }).getDate()).toBe(
      10,
    );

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

describe("buildBudgetGroupMetrics", () => {
  const groups = [
    { dre: "Grupo A", category: "Grupo A", actual: months([]), budget: months([100, 100]) },
    { dre: "Grupo B", category: "Grupo B", actual: months([]), budget: months([]) },
  ];
  const expenses = [
    { dre: "Grupo A", category: "Item A1", actual: months([40, 60]) },
    { dre: "Grupo A", category: "Item A2", actual: months([10, 0]) },
    { dre: "Grupo B", category: "Item B1", actual: months([0, 30]) },
    {
      dre: "Grupo A",
      category: "Empréstimos Bancários Rotativo",
      actual: months([999, 999]),
    },
  ];

  it("aggregates budget, actual and category contributions over the range", () => {
    const [first] = buildBudgetGroupMetrics(groups, expenses, selectMonthRange(MONTHS, 0, 1));

    expect(first.budget).toBe(200);
    expect(first.actual).toBe(110);
    expect(first.deviation).toBe(-90);
    expect(first.execution).toBeCloseTo(0.55);
    expect(first.monthsOver).toBe(0);
    expect(first.monthly.map((item) => item.actual)).toEqual([50, 60]);
    expect(first.monthly.map((item) => item.deviation)).toEqual([-50, -40]);
    expect(first.categories).toEqual([
      { category: "Item A1", total: 100, latest: 60, previous: 40 },
      { category: "Item A2", total: 10, latest: 0, previous: 10 },
    ]);
  });

  it("keeps unbudgeted groups and reports infinite execution", () => {
    const [, second] = buildBudgetGroupMetrics(groups, expenses, selectMonthRange(MONTHS, 0, 1));

    expect(second.budget).toBe(0);
    expect(second.actual).toBe(30);
    expect(second.deviation).toBe(30);
    expect(second.execution).toBe(Infinity);
    expect(second.monthsOver).toBe(1);
    expect(second.categories).toEqual([
      { category: "Item B1", total: 30, latest: 30, previous: 0 },
    ]);
  });

  it("excludes financing cash movements from actuals", () => {
    const [first] = buildBudgetGroupMetrics(groups, expenses, selectMonthRange(MONTHS, 0, 1));

    expect(first.categories.map((item) => item.category)).not.toContain(
      "Empréstimos Bancários Rotativo",
    );
  });
});

describe("buildBudgetCurveGroups", () => {
  const groups = [
    { dre: "A", category: "Grupo A", actual: months([]), budget: months([100]) },
    { dre: "B", category: "Grupo B", actual: months([]), budget: months([]) },
    { dre: "C", category: "Grupo C", actual: months([]), budget: months([100]) },
    { dre: "D", category: "Grupo D", actual: months([]), budget: months([100]) },
  ];
  const expenses = [
    { dre: "Grupo A", category: "Item A", actual: months([50]) },
    { dre: "Grupo B", category: "Item B", actual: months([30]) },
    { dre: "Grupo D", category: "Item D", actual: months([36]) },
  ];
  const params = {
    groups,
    expenseGroups: expenses,
    monthIndex: 0,
    elapsedDays: 10,
    daysInMonth: 30,
  };

  it("classifies projected overruns and ranks them by gap", () => {
    const result = buildBudgetCurveGroups(params);

    expect(result.map((item) => item.name)).toEqual(["Grupo B", "Grupo A", "Grupo D"]);
    expect(result.map((item) => item.level)).toEqual(["critical", "critical", "warning"]);
    expect(result[1].actual).toBe(50);
    expect(result[1].budget).toBe(100);
    expect(result[1].projected).toBe(150);
    expect(result[1].projectedGap).toBe(50);
    expect(result[1].gap).toBeCloseTo(50 - 100 / 3);
    expect(result[2].projectedGap).toBeCloseTo(8);
  });

  it("caps the number of returned risks", () => {
    expect(buildBudgetCurveGroups({ ...params, maxRisks: 1 })).toHaveLength(1);
  });

  it("returns an empty list when no group projects an overrun", () => {
    const result = buildBudgetCurveGroups({
      ...params,
      groups: [{ dre: "E", category: "Grupo E", actual: months([]), budget: months([100]) }],
      expenseGroups: [{ dre: "Grupo E", category: "Item E", actual: months([10]) }],
    });

    expect(result).toEqual([]);
  });
});

describe("buildBudgetProjection", () => {
  const januaryRange = selectMonthRange(MONTHS, 0, 0);
  const februaryRange = selectMonthRange(MONTHS, 1, 1);
  const groups = [{ dre: "A", category: "Grupo A", actual: months([]), budget: months([300]) }];
  const expenses = [{ dre: "Grupo A", category: "Item", actual: months([50]) }];

  it("projects the selected open month from its observed pace", () => {
    const view = buildBudgetProjection({
      budgetGroups: groups,
      expenseGroups: expenses,
      range: januaryRange,
      activeMonthCount: 6,
      asOf: "2026-01-10",
    });

    expect(view.visible).toBe(true);
    expect(view.month).toBe("Janeiro");
    expect(view.monthIndex).toBe(0);
    expect(view.cutoffLabel).toBe("10/01/2026");
    expect(view.elapsedDays).toBe(10);
    expect(view.daysInMonth).toBe(31);
    expect(view.actual).toBe(50);
    expect(view.budget).toBe(300);
    expect(view.remainingBudget).toBe(250);
    expect(view.remainingDays).toBe(21);
    expect(view.projection?.projected).toBe(155);
    expect(view.projection?.allowedDaily).toBeCloseTo(250 / 21);
    expect(view.projectionBasis).toBe("ritmo observado até 10/01/2026");
    expect(view.insight?.kind).toBe("within");
    expect(view.insight?.level).toBe("good");
    expect(view.emptyGroups).toBe(true);
    expect(view.groups).toEqual([]);

    const daily = view.daily;

    expect(daily?.labels).toHaveLength(31);
    expect(daily?.expected[0]).toBeCloseTo(300 / 31);
    expect(daily?.actual[0]).toBe(5);
    expect(daily?.actual[9]).toBe(50);
    expect(daily?.actual[10]).toBeNull();
    expect(daily?.projected?.[9]).toBe(50);
    expect(daily?.projected?.[10]).toBeCloseTo((155 * 11) / 31);
  });

  it("falls back to closed-month history when the month has no pace yet", () => {
    const view = buildBudgetProjection({
      budgetGroups: [
        { dre: "A", category: "Grupo A", actual: months([]), budget: months([0, 200]) },
      ],
      expenseGroups: [{ dre: "Grupo A", category: "Item", actual: months([50, 0]) }],
      range: februaryRange,
      activeMonthCount: 6,
      asOf: "2026-02-10",
    });

    expect(view.visible).toBe(true);
    expect(view.projection?.projected).toBe(50);
    expect(view.closedMonthCount).toBe(1);
    expect(view.historicalExpenseAverage).toBe(50);
    expect(view.projectionBasis).toBe("média de 1 mês(es) fechado(s)");
    expect(view.insight?.kind).toBe("within");
    expect(view.daily?.projected).not.toBeNull();
  });

  it("waits for history when no pace or closed month exists", () => {
    const view = buildBudgetProjection({
      budgetGroups: groups,
      expenseGroups: [{ dre: "Grupo A", category: "Item", actual: months([]) }],
      range: januaryRange,
      activeMonthCount: 6,
      asOf: "2026-01-10",
    });

    expect(view.visible).toBe(true);
    expect(view.projection?.projected).toBeNull();
    expect(view.insight?.kind).toBe("awaiting-history");
    expect(view.insight?.level).toBe("warning");
    expect(view.daily).toBeNull();
  });

  it("flags a projected overrun within the critical threshold as a warning", () => {
    const view = buildBudgetProjection({
      budgetGroups: groups,
      expenseGroups: [{ dre: "Grupo A", category: "Item", actual: months([101]) }],
      range: januaryRange,
      activeMonthCount: 6,
      asOf: "2026-01-10",
    });

    expect(view.projection?.projected).toBeCloseTo(313.1, 6);
    expect(view.insight?.kind).toBe("over");
    expect(view.insight?.level).toBe("warning");
  });

  it("hides the panel when the month is not open, not single, or unbudgeted", () => {
    const notCurrent = buildBudgetProjection({
      budgetGroups: groups,
      expenseGroups: expenses,
      range: februaryRange,
      activeMonthCount: 6,
      asOf: "2026-01-10",
    });

    expect(notCurrent.visible).toBe(false);

    const multiMonth = buildBudgetProjection({
      budgetGroups: groups,
      expenseGroups: expenses,
      range: selectMonthRange(MONTHS, 0, 1),
      activeMonthCount: 6,
      asOf: "2026-01-10",
    });

    expect(multiMonth.visible).toBe(false);

    const unbudgeted = buildBudgetProjection({
      budgetGroups: [{ dre: "A", category: "Grupo A", actual: months([]), budget: months([]) }],
      expenseGroups: expenses,
      range: januaryRange,
      activeMonthCount: 6,
      asOf: "2026-01-10",
    });

    expect(unbudgeted.visible).toBe(false);
  });

  it("handles the last day of the final month", () => {
    const decemberBudget = months([]);
    const decemberExpense = months([]);

    decemberBudget[11] = 310;
    decemberExpense[11] = 100;

    const view = buildBudgetProjection({
      budgetGroups: [{ dre: "A", category: "Grupo A", actual: months([]), budget: decemberBudget }],
      expenseGroups: [{ dre: "Grupo A", category: "Item", actual: decemberExpense }],
      range: selectMonthRange(MONTHS, 11, 11),
      activeMonthCount: 12,
      asOf: "2026-12-31",
    });

    expect(view.visible).toBe(true);
    expect(view.remainingDays).toBe(0);
    expect(view.insight?.allowedDaily).toBeNull();
    expect(view.daily?.projected?.every((value) => value === null)).toBe(true);
  });
});

describe("budgetDeviationInsights", () => {
  const range = selectMonthRange(MONTHS, 0, 1);
  const groups = [
    {
      dre: "Grupo A",
      category: "Grupo A",
      actual: months([]),
      budget: months([100, 100]),
    },
    { dre: "Grupo B", category: "Grupo B", actual: months([]), budget: months([]) },
  ];
  const expenses = [
    { dre: "Grupo A", category: "Item A1", actual: months([40, 60]) },
    { dre: "Grupo B", category: "Item B1", actual: months([0, 30]) },
  ];
  const metrics = buildBudgetGroupMetrics(groups, expenses, range);

  it("builds accumulated, worst-pressure and latest-month insights", () => {
    const insights = budgetDeviationInsights({ metrics, range });

    expect(insights.map((item) => item.kind)).toEqual([
      "accumulated",
      "worst-pressure",
      "latest-over",
    ]);
    expect(insights.map((item) => item.level)).toEqual(["good", "critical", "critical"]);
    expect(insights[0]).toMatchObject({
      totalActual: 130,
      totalBudget: 200,
      execution: 0.65,
    });
    expect(insights[1]).toMatchObject({
      group: "Grupo B",
      deviation: 30,
      monthsOver: 1,
      monthCount: 2,
      drivers: ["Item B1"],
    });
    expect(insights[2]).toMatchObject({
      latestMonth: "Fevereiro",
      latestActual: 30,
      latestBudget: 0,
      latestExecution: Infinity,
    });
  });

  it("flags accumulated deviation above the critical threshold", () => {
    const criticalMetrics = buildBudgetGroupMetrics(
      [{ dre: "A", category: "Grupo A", actual: months([]), budget: months([100]) }],
      [{ dre: "Grupo A", category: "Item", actual: months([120]) }],
      selectMonthRange(MONTHS, 0, 0),
    );
    const [accumulated] = budgetDeviationInsights({
      metrics: criticalMetrics,
      range: selectMonthRange(MONTHS, 0, 0),
    });

    expect(accumulated.kind).toBe("accumulated");
    expect(accumulated.level).toBe("critical");
    expect(accumulated.execution).toBeCloseTo(1.2);
  });

  it("adds a financial-comparable insight when the group exists", () => {
    const financialMetrics = buildBudgetGroupMetrics(
      [
        {
          dre: "Despesas Financeiras",
          category: "Despesas Financeiras",
          actual: months([]),
          budget: months([100]),
        },
      ],
      [{ dre: "Despesas Financeiras", category: "Juros", actual: months([50]) }],
      selectMonthRange(MONTHS, 0, 0),
    );
    const insights = budgetDeviationInsights({
      metrics: financialMetrics,
      range: selectMonthRange(MONTHS, 0, 0),
    });

    expect(insights.map((item) => item.kind)).toContain("financial");
    expect(insights.find((item) => item.kind === "financial")?.level).toBe("good");
  });
});

describe("budgetActionPriorities", () => {
  const range = selectMonthRange(MONTHS, 0, 1);
  const metrics = buildBudgetGroupMetrics(
    [
      {
        dre: "Grupo A",
        category: "Grupo A",
        actual: months([]),
        budget: months([100, 100]),
      },
      { dre: "Grupo B", category: "Grupo B", actual: months([]), budget: months([]) },
    ],
    [
      { dre: "Grupo A", category: "Item A1", actual: months([40, 60]) },
      { dre: "Grupo B", category: "Item B1", actual: months([0, 30]) },
    ],
    range,
  );

  it("prioritizes the largest overruns with recurrence and drivers", () => {
    const priorities = budgetActionPriorities({ metrics, range });

    expect(priorities).toHaveLength(1);
    expect(priorities[0]).toMatchObject({
      category: "Grupo B",
      deviation: 30,
      execution: Infinity,
      monthsOver: 1,
      monthCount: 2,
      recurring: true,
      level: "critical",
      suffix: null,
      latestDeviation: 30,
      drivers: [{ category: "Item B1", total: 30 }],
    });
  });

  it("derives the guidance suffix and recurring flag for sales groups", () => {
    const salesRange = selectMonthRange(MONTHS, 0, 3);
    const salesMetrics = buildBudgetGroupMetrics(
      [
        {
          dre: "Despesas de Vendas e Marketing",
          category: "Despesas de Vendas e Marketing",
          actual: months([]),
          budget: months([100, 100, 100, 100]),
        },
      ],
      [
        {
          dre: "Despesas de Vendas e Marketing",
          category: "Comissões",
          actual: months([150, 120, 110, 90]),
        },
      ],
      salesRange,
    );
    const [priority] = budgetActionPriorities({ metrics: salesMetrics, range: salesRange });

    expect(priority).toMatchObject({
      category: "Despesas de Vendas e Marketing",
      deviation: 70,
      monthsOver: 3,
      monthCount: 4,
      recurring: true,
      level: "warning",
      suffix: "vendas",
      latestDeviation: -10,
    });
  });

  it("caps the action plan at the four largest overruns", () => {
    const categories = ["Grupo A", "Grupo B", "Grupo C", "Grupo D", "Grupo E"];
    const actuals = [300, 200, 150, 120, 110];
    const capMetrics = buildBudgetGroupMetrics(
      categories.map((category) => ({
        dre: category,
        category,
        actual: months([]),
        budget: months([100]),
      })),
      categories.map((category, index) => ({
        dre: category,
        category: `Item ${category}`,
        actual: months([actuals[index]]),
      })),
      selectMonthRange(MONTHS, 0, 0),
    );
    const priorities = budgetActionPriorities({
      metrics: capMetrics,
      range: selectMonthRange(MONTHS, 0, 0),
    });

    expect(priorities).toHaveLength(4);
    expect(priorities.map((item) => item.category)).toEqual([
      "Grupo A",
      "Grupo B",
      "Grupo C",
      "Grupo D",
    ]);
  });

  it("returns no priorities when every group is within budget", () => {
    const underMetrics = buildBudgetGroupMetrics(
      [{ dre: "A", category: "Grupo A", actual: months([]), budget: months([100]) }],
      [{ dre: "Grupo A", category: "Item", actual: months([50]) }],
      selectMonthRange(MONTHS, 0, 0),
    );

    expect(
      budgetActionPriorities({
        metrics: underMetrics,
        range: selectMonthRange(MONTHS, 0, 0),
      }),
    ).toEqual([]);
  });
});
