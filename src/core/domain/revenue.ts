import { safeDivide, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { ExpenseGroup, Revenue } from "@/types";
import { aggregateExpenses, filterManagerialExpenseGroups } from "./expenses";
import type { MonthRange } from "./month-selection";

export interface RevenueChannelPeriod {
  channel: string;
  revenue: number;
  target: number | null;
  difference: number | null;
  attainment: number | null;
}

export interface RevenueExpenseRow {
  month: (typeof MONTHS)[number];
  revenue: number;
  hasRevenue: boolean;
  expense: number;
  previousMonth: (typeof MONTHS)[number] | null;
  previousRevenue: number;
  previousExpense: number;
  revenueGrowth: number | null;
  expenseGrowth: number | null;
  ratio: number | null;
  operationalEfficiency: number | null;
}

export interface RevenueExpenseComparison {
  rows: RevenueExpenseRow[];
  comparableRows: RevenueExpenseRow[];
  totalRevenue: number;
  totalExpenseComparable: number;
  ratio: number | null;
}

export function revenueTotal(revenue: Revenue | null | undefined, month: string): number {
  const item = (revenue?.totals ?? []).find((entry) => entry.month === month);

  return item ? Number(item.revenue || 0) : 0;
}

export function revenueTarget(revenue: Revenue | null | undefined, month: string): number | null {
  const item = (revenue?.totals ?? []).find((entry) => entry.month === month);

  if (!item || item.target === null || item.target === undefined) return null;

  return Number(item.target) || 0;
}

export function revenueHasTargets(revenue: Revenue | null | undefined): boolean {
  if (typeof revenue?.hasTargets === "boolean") return revenue.hasTargets;

  return (revenue?.totals ?? []).some(
    (item) =>
      item.target !== null &&
      item.target !== undefined &&
      Math.abs(Number(item.target) || 0) > 0,
  );
}

export function revenueChannelsForRange(
  revenue: Revenue | null | undefined,
  range: MonthRange,
): RevenueChannelPeriod[] {
  const hasTargets = revenueHasTargets(revenue);

  return (revenue?.channels ?? [])
    .map((channel) => {
      const months = channel.months.filter((item) => range.months.includes(item.month));
      const revenueValue = sum(months.map((item) => item.revenue));
      const targetValues = months
        .map((item) => item.target)
        .filter((value): value is number => value !== null && value !== undefined);
      const target = hasTargets && targetValues.length ? sum(targetValues) : null;

      return {
        channel: channel.channel,
        revenue: revenueValue,
        target,
        difference: target === null ? null : revenueValue - target,
        attainment: target !== null && target !== 0 ? safeDivide(revenueValue, target) : null,
      };
    })
    .filter((item) => item.revenue || (item.target !== null && item.target !== 0));
}

export function buildRevenueExpenseComparison(params: {
  revenue: Revenue | null | undefined;
  expenseGroups: readonly ExpenseGroup[];
  range: MonthRange;
  dre?: string;
}): RevenueExpenseComparison {
  const { revenue, expenseGroups, range, dre = "all" } = params;
  const filteredGroups = filterManagerialExpenseGroups(expenseGroups, dre);
  const expenseMonthly = aggregateExpenses(filteredGroups, range, "actual");

  const expenseForMonth = (month: string): number => {
    const monthIndex = MONTHS.indexOf(month as (typeof MONTHS)[number]);
    if (monthIndex < 0) return 0;

    return sum(
      filteredGroups.map((group) => Number(group.actual?.[monthIndex] || 0)),
    );
  };

  const rows = range.months.map((month, index) => {
    const monthIndex = MONTHS.indexOf(month);
    const previousMonth = monthIndex > 0 ? MONTHS[monthIndex - 1] : null;
    const revenueValue = revenueTotal(revenue, month);
    const hasRevenue = revenueValue > 0;
    const expense = Number(expenseMonthly[index] || 0);
    const previousRevenue = previousMonth ? revenueTotal(revenue, previousMonth) : 0;
    const previousExpense = previousMonth ? expenseForMonth(previousMonth) : 0;
    const revenueGrowth =
      hasRevenue && previousRevenue > 0
        ? safeDivide(revenueValue - previousRevenue, previousRevenue)
        : null;
    const expenseGrowth =
      previousMonth && previousExpense > 0
        ? safeDivide(expense - previousExpense, previousExpense)
        : null;
    const ratio = hasRevenue ? safeDivide(expense, revenueValue) : null;

    return {
      month,
      revenue: revenueValue,
      hasRevenue,
      expense,
      previousMonth,
      previousRevenue,
      previousExpense,
      revenueGrowth,
      expenseGrowth,
      ratio,
      operationalEfficiency: ratio === null ? null : 1 - ratio,
    };
  });

  const comparableRows = rows.filter((row) => row.hasRevenue);
  const totalRevenue = sum(comparableRows.map((row) => row.revenue));
  const totalExpenseComparable = sum(comparableRows.map((row) => row.expense));

  return {
    rows,
    comparableRows,
    totalRevenue,
    totalExpenseComparable,
    ratio: totalRevenue > 0 ? safeDivide(totalExpenseComparable, totalRevenue) : null,
  };
}
