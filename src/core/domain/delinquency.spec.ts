import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";
import type { Delinquency } from "@/types";

import {
  aggregateDelinquencyCreditors,
  buildDelinquencyMonthlySeries,
  buildDelinquencyRecords,
  buildDelinquencyRecurringRows,
  delinquencyAvailableMonths,
  delinquencyCreditorNames,
  delinquencyInsights,
  delinquencyRecurringSummary,
  delinquencyTotals,
  delinquencyTrend,
  filterDelinquencyCreditors,
  isRecurringCreditor,
  recurringDelinquencyCreditors,
} from "./delinquency";
import type {
  DelinquencyCreditorAggregate,
  DelinquencyMonthlyPoint,
} from "./delinquency";
import { selectMonthRange } from "./month-selection";

const delinquency: Delinquency = [
  {
    month: "Janeiro",
    creditors: [
      { name: "Credor A", deposited: 1000, returned: 20 },
      { name: "Credor B", deposited: 500, returned: 0 },
    ],
  },
  {
    month: "Fevereiro",
    creditors: [{ name: "Credor A", deposited: 1000, returned: 30 }],
  },
  {
    month: "Março",
    creditors: [{ name: "Credor A", deposited: 1000, returned: 40 }],
  },
  {
    month: "Abril",
    creditors: [{ name: "Credor C", deposited: 0, returned: 0 }],
  },
];

describe("delinquency calculations", () => {
  it("flattens records within the range and creditor filter", () => {
    const range = selectMonthRange(MONTHS, 0, 2);

    expect(buildDelinquencyRecords(delinquency, range)).toHaveLength(4);
    expect(buildDelinquencyRecords(delinquency, range, "Credor A")).toHaveLength(3);
    expect(
      buildDelinquencyRecords(delinquency, range, "Credor A")[0],
    ).toMatchObject({ month: "Janeiro", name: "Credor A", deposited: 1000, returned: 20, rate: 0.02 });
  });

  it("marks months without records or deposit as null", () => {
    const range = selectMonthRange(MONTHS, 0, 4);
    const records = buildDelinquencyRecords(delinquency, range);
    const monthly = buildDelinquencyMonthlySeries(records, range);

    expect(monthly[0]).toEqual({
      month: "Janeiro",
      deposited: 1500,
      returned: 20,
      rate: 20 / 1500,
      hasData: true,
    });
    expect(monthly[3]).toEqual({
      month: "Abril",
      deposited: null,
      returned: null,
      rate: null,
      hasData: false,
    });
    expect(monthly[4]).toEqual({
      month: "Maio",
      deposited: null,
      returned: null,
      rate: null,
      hasData: false,
    });
  });

  it("aggregates creditors and detects recurrence", () => {
    const range = selectMonthRange(MONTHS, 0, 2);
    const aggregates = aggregateDelinquencyCreditors(buildDelinquencyRecords(delinquency, range));
    const creditorA = aggregates.find((item) => item.name === "Credor A");

    expect(creditorA).toMatchObject({
      deposited: 3000,
      returned: 90,
      monthsWithReturns: 3,
      rate: 0.03,
    });
    expect(isRecurringCreditor(creditorA!)).toBe(true);
    expect(recurringDelinquencyCreditors(buildDelinquencyRecords(delinquency, range))).toHaveLength(1);
  });

  it("computes period totals", () => {
    const range = selectMonthRange(MONTHS, 0, 2);
    const totals = delinquencyTotals(buildDelinquencyRecords(delinquency, range));

    expect(totals).toEqual({ deposited: 3500, returned: 90, rate: 90 / 3500 });
  });
});

function monthlyPoint(
  month: DelinquencyMonthlyPoint["month"],
  rate: number | null,
): DelinquencyMonthlyPoint {
  const hasData = rate !== null;

  return {
    month,
    deposited: hasData ? 1000 : null,
    returned: hasData ? rate * 1000 : null,
    rate,
    hasData,
  };
}

function creditor(
  name: string,
  rate: number,
  returned = rate * 1000,
): DelinquencyCreditorAggregate {
  return {
    name,
    deposited: 1000,
    returned,
    monthsWithReturns: 3,
    rate,
  };
}

describe("delinquency page helpers", () => {
  it("derives available months and sorted creditor names", () => {
    expect(delinquencyAvailableMonths(delinquency)).toEqual([
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
    ]);
    expect(delinquencyCreditorNames(delinquency)).toEqual([
      "Credor A",
      "Credor B",
      "Credor C",
    ]);
  });

  it("filters creditors by risk bucket", () => {
    const creditors = [creditor("A", 0.01), creditor("B", 0.04), creditor("C", 0.1)];

    expect(filterDelinquencyCreditors(creditors, "all")).toHaveLength(3);
    expect(filterDelinquencyCreditors(creditors, "good").map((item) => item.name)).toEqual(["A"]);
    expect(filterDelinquencyCreditors(creditors, "warning").map((item) => item.name)).toEqual([
      "B",
    ]);
    expect(filterDelinquencyCreditors(creditors, "critical").map((item) => item.name)).toEqual([
      "C",
    ]);
  });

  it("classifies the monthly trend", () => {
    expect(
      delinquencyTrend([monthlyPoint("Janeiro", 0.01), monthlyPoint("Fevereiro", 0.025)]),
    ).toEqual({ change: 1.5, level: "critical" });
    const improving = delinquencyTrend([
      monthlyPoint("Janeiro", 0.05),
      monthlyPoint("Fevereiro", 0.04),
    ]);
    expect(improving.level).toBe("good");
    expect(improving.change).toBeCloseTo(-0.2);
    expect(delinquencyTrend([monthlyPoint("Janeiro", 0.01)])).toEqual({
      change: null,
      level: "warning",
    });
    expect(delinquencyTrend([])).toEqual({ change: null, level: "warning" });
  });

  it("builds the four legacy insights", () => {
    const monthly = [monthlyPoint("Janeiro", 0.01), monthlyPoint("Fevereiro", 0.025)];
    const creditors = [creditor("B", 0.025, 20), creditor("A", 0.01, 10)];
    const items = delinquencyInsights(monthly, creditors, 90 / 3500);

    expect(items.map((item) => item.kind)).toEqual([
      "highest-month",
      "highest-impact",
      "consolidated",
    ]);
    expect(items[0]).toMatchObject({ month: "Fevereiro", level: "warning", returned: 25 });
    expect(items[1]).toMatchObject({ creditor: "B", level: "warning", returned: 20 });
    expect(items[2]).toMatchObject({ level: "good", totalRate: 90 / 3500 });

    const critical = delinquencyInsights(
      monthly,
      [creditor("C", 0.1), creditor("D", 0.08)],
      0.1,
    );

    expect(critical.map((item) => item.kind)).toEqual([
      "highest-month",
      "highest-impact",
      "concentration",
      "consolidated",
    ]);
    expect(critical[2]).toMatchObject({ level: "critical", creditors: ["C", "D"] });
    expect(critical[3]).toMatchObject({ level: "critical" });
  });

  it("keeps only the consolidated insight without data", () => {
    expect(delinquencyInsights([], [], 0)).toEqual([
      { kind: "consolidated", level: "good", totalRate: 0 },
    ]);
  });

  it("summarizes recurring creditors", () => {
    const range = selectMonthRange(MONTHS, 0, 2);
    const records = buildDelinquencyRecords(delinquency, range);
    const recurring = aggregateDelinquencyCreditors(records).filter(isRecurringCreditor);

    expect(delinquencyRecurringSummary(records, recurring)).toEqual({
      count: 1,
      returned: 90,
      participation: 1,
      averageRate: 0.03,
    });
  });

  it("builds recurring rows with monthly detail, share, trend, and interpretation", () => {
    const range = selectMonthRange(MONTHS, 0, 2);
    const records = buildDelinquencyRecords(delinquency, range);
    const recurring = aggregateDelinquencyCreditors(records).filter(isRecurringCreditor);
    const [row] = buildDelinquencyRecurringRows(records, recurring, range);

    expect(row?.monthly).toEqual([
      { month: "Janeiro", deposited: 1000, returned: 20, rate: 0.02 },
      { month: "Fevereiro", deposited: 1000, returned: 30, rate: 0.03 },
      { month: "Março", deposited: 1000, returned: 40, rate: 0.04 },
    ]);
    expect(row).toMatchObject({ share: 1, trend: 1, interpretation: "good" });

    const [critical] = buildDelinquencyRecurringRows(
      records,
      [{ ...creditor("Credor A", 0.06), deposited: 3000, returned: 90, monthsWithReturns: 3 }],
      range,
    );
    expect(critical?.interpretation).toBe("critical");

    const oneMonth = selectMonthRange(MONTHS, 0, 0);
    const [shortRow] = buildDelinquencyRecurringRows(
      buildDelinquencyRecords(delinquency, oneMonth),
      [{ ...creditor("Credor A", 0.02), deposited: 1000, returned: 20, monthsWithReturns: 3 }],
      oneMonth,
    );
    expect(shortRow?.trend).toBe(0);
  });
});
