import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";

import { buildHomeView } from "./home";

describe("buildHomeView", () => {
  it("normalizes a reversed range and abbreviates month labels", () => {
    const view = buildHomeView(DEMO_DATA, 5, 2);

    expect(view.start).toBe(2);
    expect(view.end).toBe(5);
    expect(view.months).toEqual(["Março", "Abril", "Maio", "Junho"]);
    expect(view.monthLabels).toEqual(["Mar", "Abr", "Mai", "Jun"]);
    expect(view.monthCount).toBe(4);
  });

  it("derives the seed KPIs and series over Janeiro through Junho", () => {
    const view = buildHomeView(DEMO_DATA, 0, 5);

    expect(view.monthLabels).toEqual(["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"]);
    expect(view.totals.revenueTotal).toBe(75000);
    expect(view.totals.expenseTotal).toBe(39600);
    expect(view.totals.result).toBe(35400);
    expect(view.totals.margin).toBeCloseTo(0.472, 6);
    expect(view.revenueExpense.revenue).toEqual([10000, 11000, 12000, 13000, 14000, 15000]);
    expect(view.revenueExpense.expense).toEqual([6500, 6540, 6580, 6620, 6660, 6700]);
    expect(view.budgetActual.budget).toEqual([6600, 6640, 6680, 6720, 6760, 6800]);
    expect(view.budgetActual.actual).toEqual([6500, 6540, 6580, 6620, 6660, 6700]);
  });

  it("returns at most five indicator rows", () => {
    const view = buildHomeView(DEMO_DATA, 0, 5);

    expect(view.indicators).toHaveLength(5);
    expect(view.indicators.at(-1)?.id).toBe("solvency");
  });

  it("keeps delinquency months without data as null gaps", () => {
    const view = buildHomeView(DEMO_DATA, 0, 5);

    expect(view.delinquency.returned).toEqual([10, 20, null, null, null, null]);
    expect(view.delinquency.rate?.[0]).toBeCloseTo(0.01, 6);
    expect(view.delinquency.rate?.[1]).toBeCloseTo(0.025, 6);
    expect(view.delinquency.rate?.slice(2)).toEqual([null, null, null, null]);
  });

  it("treats zero-deposit months as gaps", () => {
    const data = {
      ...DEMO_DATA,
      delinquency: [
        {
          month: "Janeiro" as const,
          creditors: [{ name: "Credor", deposited: 0, returned: 5 }],
        },
      ],
    };

    const view = buildHomeView(data, 0, 0);

    expect(view.delinquency.returned).toEqual([null]);
    expect(view.delinquency.rate).toEqual([null]);
  });
});
