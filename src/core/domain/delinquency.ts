import { average, safeDivide, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { Delinquency, MonthName } from "@/types";
import {
  DELINQUENCY_CRITICAL_RATE,
  DELINQUENCY_GOOD_RATE,
  delinquencyRisk,
} from "./health";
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

export type DelinquencyRiskBucket = "all" | "good" | "warning" | "critical";
export type DelinquencyTrendLevel = "good" | "warning" | "critical";

export interface DelinquencyTrend {
  change: number | null;
  level: DelinquencyTrendLevel;
}

export function delinquencyAvailableMonths(
  delinquency: readonly Delinquency[number][],
): MonthName[] {
  const present = new Set(delinquency.map((item) => item.month));

  return MONTHS.filter((month) => present.has(month));
}

export function delinquencyCreditorNames(
  delinquency: readonly Delinquency[number][],
): string[] {
  return [...new Set(delinquency.flatMap((item) => item.creditors.map((c) => c.name)))].sort();
}

export function filterDelinquencyCreditors(
  creditors: readonly DelinquencyCreditorAggregate[],
  risk: DelinquencyRiskBucket,
): DelinquencyCreditorAggregate[] {
  if (risk === "all") return [...creditors];

  return creditors.filter((creditor) => delinquencyRisk(creditor.rate).key === risk);
}

export function delinquencyTrend(
  monthly: readonly DelinquencyMonthlyPoint[],
): DelinquencyTrend {
  const valid = monthly.filter((point) => point.hasData && point.rate !== null);

  if (valid.length < 2) return { change: null, level: "warning" };

  const previous = valid[valid.length - 2]?.rate ?? 0;
  const current = valid[valid.length - 1]?.rate ?? 0;
  const change = safeDivide(current - previous, previous || 1);
  const level: DelinquencyTrendLevel =
    change > 0.15 ? "critical" : change > 0 ? "warning" : "good";

  return { change, level };
}

export type DelinquencyInsightKind =
  | "highest-month"
  | "highest-impact"
  | "concentration"
  | "consolidated";

export interface DelinquencyInsight {
  kind: DelinquencyInsightKind;
  level: DelinquencyTrendLevel;
  month?: MonthName;
  rate?: number;
  returned?: number;
  creditor?: string;
  creditors?: string[];
  totalRate: number;
}

export function delinquencyInsights(
  monthly: readonly DelinquencyMonthlyPoint[],
  creditors: readonly DelinquencyCreditorAggregate[],
  totalRate: number,
): DelinquencyInsight[] {
  const valid = monthly.filter((point) => point.hasData && point.rate !== null);
  const highestMonth = [...valid].sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))[0];
  const highestImpact = [...creditors].sort((a, b) => b.returned - a.returned)[0];
  const deteriorating = creditors
    .filter((creditor) => creditor.rate > DELINQUENCY_CRITICAL_RATE)
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 2);

  const insights: DelinquencyInsight[] = [];

  if (highestMonth) {
    insights.push({
      kind: "highest-month",
      level: (highestMonth.rate ?? 0) > DELINQUENCY_CRITICAL_RATE ? "critical" : "warning",
      month: highestMonth.month,
      rate: highestMonth.rate ?? 0,
      returned: highestMonth.returned ?? 0,
      totalRate,
    });
  }

  if (highestImpact) {
    insights.push({
      kind: "highest-impact",
      level: highestImpact.rate > DELINQUENCY_CRITICAL_RATE ? "critical" : "warning",
      creditor: highestImpact.name,
      rate: highestImpact.rate,
      returned: highestImpact.returned,
      totalRate,
    });
  }

  if (deteriorating.length) {
    insights.push({
      kind: "concentration",
      level: "critical",
      creditors: deteriorating.map((creditor) => creditor.name),
      totalRate,
    });
  }

  insights.push({
    kind: "consolidated",
    level: totalRate <= DELINQUENCY_GOOD_RATE
      ? "good"
      : totalRate <= DELINQUENCY_CRITICAL_RATE
        ? "warning"
        : "critical",
    totalRate,
  });

  return insights;
}

export interface DelinquencyRecurringSummary {
  count: number;
  returned: number;
  participation: number;
  averageRate: number;
}

export function delinquencyRecurringSummary(
  records: readonly DelinquencyRecord[],
  recurringCreditors: readonly DelinquencyCreditorAggregate[],
): DelinquencyRecurringSummary {
  const totalReturned = sum(records.map((record) => record.returned));
  const returned = sum(recurringCreditors.map((creditor) => creditor.returned));

  return {
    count: recurringCreditors.length,
    returned,
    participation: safeDivide(returned, totalReturned),
    averageRate: average(recurringCreditors.map((creditor) => creditor.rate)),
  };
}

export interface DelinquencyCreditorMonth {
  month: MonthName;
  deposited: number;
  returned: number;
  rate: number;
}

export interface DelinquencyRecurringRow {
  creditor: DelinquencyCreditorAggregate;
  monthly: DelinquencyCreditorMonth[];
  share: number;
  trend: number;
  interpretation: DelinquencyTrendLevel;
}

export function buildDelinquencyRecurringRows(
  records: readonly DelinquencyRecord[],
  recurringCreditors: readonly DelinquencyCreditorAggregate[],
  range: MonthRange,
): DelinquencyRecurringRow[] {
  const totalReturned = sum(records.map((record) => record.returned));

  return recurringCreditors.map((creditor) => {
    const monthly = range.months.map((month) => {
      const record = records.find(
        (item) => item.month === month && item.name === creditor.name,
      );
      const returned = record?.returned ?? 0;
      const deposited = record?.deposited ?? 0;

      return { month, deposited, returned, rate: safeDivide(returned, deposited) };
    });
    const returnedMonths = monthly.filter((point) => point.returned > 0);
    const first = returnedMonths[0];
    const last = returnedMonths.at(-1);
    const trend =
      returnedMonths.length > 1 && first && last
        ? safeDivide(last.returned - first.returned, Math.abs(first.returned || 1))
        : 0;
    const interpretation: DelinquencyTrendLevel =
      creditor.rate > DELINQUENCY_CRITICAL_RATE
        ? "critical"
        : creditor.rate > DELINQUENCY_GOOD_RATE
          ? "warning"
          : "good";

    return {
      creditor,
      monthly,
      share: safeDivide(creditor.returned, totalReturned),
      trend,
      interpretation,
    };
  });
}
