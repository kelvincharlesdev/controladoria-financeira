import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "@/core/seed";
import { MONTHS, type Delinquency } from "@/types";

import { buildDelinquencyView, type DelinquencyFilters } from "./delinquency";

const ACTIVE_MONTHS = MONTHS.slice(0, 6);

function filters(overrides: Partial<DelinquencyFilters> = {}): DelinquencyFilters {
  return { start: null, end: null, creditor: "all", risk: "all", ...overrides };
}

const creditorValues = [
  { name: "Credor A", returned: 10 },
  { name: "Credor B", returned: 50 },
  { name: "Credor C", returned: 100 },
  { name: "Credor D", returned: 20 },
  { name: "Credor E", returned: 30 },
  { name: "Credor F", returned: 40 },
  { name: "Credor G", returned: 60 },
  { name: "Credor H", returned: 70 },
];

const synthetic: Delinquency = MONTHS.slice(0, 3).map((month) => ({
  month,
  creditors: creditorValues.map((item) => ({
    name: item.name,
    deposited: 1000,
    returned: item.returned,
  })),
}));

const syntheticData = { ...DEMO_DATA, delinquency: synthetic };

describe("buildDelinquencyView", () => {
  it("derives seed options, defaults, totals, trend, and ranking", () => {
    const view = buildDelinquencyView(DEMO_DATA, ACTIVE_MONTHS, filters());

    expect(view.monthOptions).toEqual([
      { index: 0, month: "Janeiro" },
      { index: 1, month: "Fevereiro" },
    ]);
    expect(view.start).toBe(0);
    expect(view.end).toBe(1);
    expect(view.months).toEqual(["Janeiro", "Fevereiro"]);
    expect(view.creditorOptions).toEqual(["Credor Sintético A", "Credor Sintético B"]);
    expect(view.totals).toEqual({ deposited: 1800, returned: 30, rate: 30 / 1800 });
    expect(view.rateLevel).toBe("good");
    expect(view.trend).toEqual({ change: 1.5, level: "critical" });
    expect(view.recurringCount).toBe(0);
    expect(view.recurring).toMatchObject({ count: 0, returned: 0, participation: 0 });
    expect(view.concentration.map((item) => item.name)).toEqual([
      "Credor Sintético B",
      "Credor Sintético A",
    ]);
    expect(view.ranking.map((item) => item.name)).toEqual([
      "Credor Sintético B",
      "Credor Sintético A",
    ]);
    expect(view.ranking[0]?.risk).toEqual({ key: "good", label: "Controlado" });
    expect(view.insights.map((item) => item.kind)).toEqual([
      "highest-month",
      "highest-impact",
      "consolidated",
    ]);
  });

  it("applies credential and risk filters without changing the totals basis", () => {
    const base = buildDelinquencyView(syntheticData, ACTIVE_MONTHS, filters());
    const critical = buildDelinquencyView(syntheticData, ACTIVE_MONTHS, filters({ risk: "critical" }));
    const warning = buildDelinquencyView(syntheticData, ACTIVE_MONTHS, filters({ risk: "warning" }));
    const good = buildDelinquencyView(syntheticData, ACTIVE_MONTHS, filters({ risk: "good" }));
    const single = buildDelinquencyView(
      syntheticData,
      ACTIVE_MONTHS,
      filters({ creditor: "Credor B" }),
    );

    expect(base.ranking).toHaveLength(8);
    expect(critical.totals).toEqual(base.totals);
    expect(critical.monthly).toEqual(base.monthly);
    expect(critical.ranking.map((item) => item.name)).toEqual([
      "Credor C",
      "Credor H",
      "Credor G",
    ]);
    expect(warning.ranking.map((item) => item.name)).toEqual(["Credor B", "Credor F"]);
    expect(good.ranking.map((item) => item.name)).toEqual([
      "Credor E",
      "Credor D",
      "Credor A",
    ]);
    expect(single.totals).toEqual({ deposited: 3000, returned: 150, rate: 0.05 });
    expect(single.ranking.map((item) => item.name)).toEqual(["Credor B"]);
    expect(single.recurringCount).toBe(1);
  });

  it("caps concentration at seven and ranking at twelve", () => {
    const view = buildDelinquencyView(syntheticData, ACTIVE_MONTHS, filters());

    expect(view.concentration).toHaveLength(7);
    expect(view.concentration.map((item) => item.name)).toEqual([
      "Credor C",
      "Credor H",
      "Credor G",
      "Credor B",
      "Credor F",
      "Credor E",
      "Credor D",
    ]);
    expect(view.concentration[0]?.risk).toBe("critical");
    expect(view.ranking).toHaveLength(8);
  });

  it("builds recurring rows sorted by returned amount", () => {
    const view = buildDelinquencyView(syntheticData, ACTIVE_MONTHS, filters());

    expect(view.recurring).toMatchObject({
      count: 8,
      returned: 1140,
      participation: 1,
    });
    expect(view.recurring.averageRate).toBeCloseTo(0.38 / 8);
    expect(view.recurring.rows.map((row) => row.creditor.name)[0]).toBe("Credor C");
    expect(view.recurring.rows[0]).toMatchObject({
      share: 300 / 1140,
      trend: 0,
      interpretation: "critical",
    });
    expect(view.recurring.rows[0]?.monthly).toHaveLength(3);
  });

  it("renders empty states when the risk filter excludes every creditor", () => {
    const view = buildDelinquencyView(
      syntheticData,
      ACTIVE_MONTHS,
      filters({ creditor: "Credor A", risk: "critical" }),
    );

    expect(view.ranking).toEqual([]);
    expect(view.concentration).toEqual([]);
    expect(view.recurringCount).toBe(0);
    expect(view.recurring.rows).toEqual([]);
    expect(view.insights.map((item) => item.kind)).toEqual([
      "highest-month",
      "consolidated",
    ]);
  });

  it("accepts reversed ranges and keeps the chosen select values", () => {
    const view = buildDelinquencyView(syntheticData, ACTIVE_MONTHS, filters({ start: 2, end: 0 }));

    expect(view.start).toBe(2);
    expect(view.end).toBe(0);
    expect(view.months).toEqual(["Janeiro", "Fevereiro", "Março"]);
  });

  it("falls back to safe defaults without delinquency months", () => {
    const view = buildDelinquencyView(
      { ...DEMO_DATA, delinquency: [] },
      ACTIVE_MONTHS,
      filters(),
    );

    expect(view.monthOptions).toEqual([]);
    expect(view.start).toBe(0);
    expect(view.end).toBe(0);
    expect(view.months).toEqual(["Janeiro"]);
    expect(view.totals).toEqual({ deposited: 0, returned: 0, rate: 0 });
    expect(view.trend).toEqual({ change: null, level: "warning" });
    expect(view.creditorOptions).toEqual([]);
  });
});
