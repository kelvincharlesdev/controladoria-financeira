import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";
import type { Delinquency } from "@/types";

import {
  aggregateDelinquencyCreditors,
  buildDelinquencyMonthlySeries,
  buildDelinquencyRecords,
  delinquencyTotals,
  isRecurringCreditor,
  recurringDelinquencyCreditors,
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
