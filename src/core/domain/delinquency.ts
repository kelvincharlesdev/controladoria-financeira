import { safeDivide, sum } from "@/core/format";

import type { Delinquency, MonthName } from "@/types";
import type { MonthRange } from "./month-selection";

export interface DelinquencyRecord {
  month: MonthName;
  name: string;
  deposited: number;
  returned: number;
  rate: number;
}

export interface DelinquencyMonthlyPoint {
  month: MonthName;
  deposited: number | null;
  returned: number | null;
  rate: number | null;
  hasData: boolean;
}

export interface DelinquencyCreditorAggregate {
  name: string;
  deposited: number;
  returned: number;
  monthsWithReturns: number;
  rate: number;
}

export interface DelinquencyTotals {
  deposited: number;
  returned: number;
  rate: number;
}

export function buildDelinquencyRecords(
  delinquency: readonly Delinquency[number][],
  range: MonthRange,
  selectedCreditor = "all",
): DelinquencyRecord[] {
  return delinquency
    .filter((item) => range.months.includes(item.month))
    .flatMap((item) =>
      item.creditors
        .filter((creditor) => selectedCreditor === "all" || creditor.name === selectedCreditor)
        .map((creditor) => ({
          month: item.month,
          name: creditor.name,
          deposited: creditor.deposited,
          returned: creditor.returned,
          rate: safeDivide(creditor.returned, creditor.deposited),
        })),
    );
}

export function buildDelinquencyMonthlySeries(
  records: readonly DelinquencyRecord[],
  range: MonthRange,
): DelinquencyMonthlyPoint[] {
  return range.months.map((month) => {
    const rows = records.filter((record) => record.month === month);
    const deposited = sum(rows.map((row) => row.deposited));
    const returned = sum(rows.map((row) => row.returned));
    const hasData = rows.length > 0 && deposited > 0;

    return {
      month,
      deposited: hasData ? deposited : null,
      returned: hasData ? returned : null,
      rate: hasData ? safeDivide(returned, deposited) : null,
      hasData,
    };
  });
}

export function aggregateDelinquencyCreditors(
  records: readonly DelinquencyRecord[],
): DelinquencyCreditorAggregate[] {
  const map = new Map<string, DelinquencyCreditorAggregate>();

  records.forEach((record) => {
    const current = map.get(record.name) ?? {
      name: record.name,
      deposited: 0,
      returned: 0,
      monthsWithReturns: 0,
      rate: 0,
    };

    current.deposited += record.deposited;
    current.returned += record.returned;
    current.monthsWithReturns += record.returned > 0 ? 1 : 0;
    map.set(record.name, current);
  });

  return [...map.values()].map((item) => ({
    ...item,
    rate: safeDivide(item.returned, item.deposited),
  }));
}

export function isRecurringCreditor(creditor: DelinquencyCreditorAggregate): boolean {
  return creditor.monthsWithReturns >= 3;
}

export function recurringDelinquencyCreditors(
  records: readonly DelinquencyRecord[],
): DelinquencyCreditorAggregate[] {
  return aggregateDelinquencyCreditors(records).filter(isRecurringCreditor);
}

export function delinquencyTotals(records: readonly DelinquencyRecord[]): DelinquencyTotals {
  const deposited = sum(records.map((record) => record.deposited));
  const returned = sum(records.map((record) => record.returned));

  return { deposited, returned, rate: safeDivide(returned, deposited) };
}
