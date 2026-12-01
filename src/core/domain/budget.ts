import { safeDivide, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { BudgetGroup, ExpenseGroup } from "@/types";
import { groupActualForRange } from "./expenses";
import type { MonthRange } from "./month-selection";

export interface BudgetSeries {
  actualMonthly: number[];
  budgetMonthly: number[];
  totalActual: number;
  totalBudget: number;
  deviation: number;
  execution: number;
  latestActual: number;
  latestBudget: number;
  latestDeviation: number;
}

export interface BudgetProjection {
  elapsedDays: number;
  daysInMonth: number;
  remainingDays: number;
  elapsedShare: number;
  actual: number;
  budget: number;
  expectedToDate: number;
  curveGap: number;
  dailyPace: number | null;
  historicalExpenseAverage: number | null;
  projected: number | null;
  projectedDeviation: number | null;
  projectedExecution: number | null;
  remainingBudget: number;
  allowedDaily: number | null;
  paceAdjustment: number | null;
}

export function effectiveBudgetForGroup(group: BudgetGroup, monthIndex: number): number {
  return Math.max(0, Number(group.budget?.[monthIndex] || 0));
}

export function buildBudgetSeries(params: {
  budgetGroups: readonly BudgetGroup[];
  expenseGroups: readonly ExpenseGroup[];
  range: MonthRange;
}): BudgetSeries {
  const { budgetGroups, expenseGroups, range } = params;

  const actualMonthly = range.months.map((month) => {
    const monthIndex = MONTHS.indexOf(month);

    return sum(
      budgetGroups.map((group) =>
        groupActualForRange(expenseGroups, group.category, {
          start: monthIndex,
          end: monthIndex,
          months: [month],
        }),
      ),
    );
  });

  const budgetMonthly = range.months.map((month) =>
    sum(budgetGroups.map((group) => effectiveBudgetForGroup(group, MONTHS.indexOf(month)))),
  );

  const totalActual = sum(actualMonthly);
  const totalBudget = sum(budgetMonthly);
  const deviation = totalActual - totalBudget;
  const execution = safeDivide(totalActual, totalBudget);
  const latestActual = actualMonthly.at(-1) || 0;
  const latestBudget = budgetMonthly.at(-1) || 0;
  const latestDeviation = safeDivide(latestActual - latestBudget, latestBudget || 1);

  return {
    actualMonthly,
    budgetMonthly,
    totalActual,
    totalBudget,
    deviation,
    execution,
    latestActual,
    latestBudget,
    latestDeviation,
  };
}

export function budgetDaysInMonth(monthIndex: number): number {
  return new Date(2026, monthIndex + 1, 0).getDate();
}

export function budgetCutoffDate(params: {
  monthIndex: number;
  today: Date;
  baseCutoffDate?: string | null;
  indicatorDates?: readonly Date[];
}): Date {
  const { monthIndex, today, baseCutoffDate = null, indicatorDates = [] } = params;
  const explicitCutoff = baseCutoffDate
    ? new Date(`${baseCutoffDate}T12:00:00`)
    : null;

  if (
    explicitCutoff &&
    !Number.isNaN(explicitCutoff.getTime()) &&
    explicitCutoff.getFullYear() === 2026 &&
    explicitCutoff.getMonth() === monthIndex &&
    explicitCutoff <= today
  ) {
    return explicitCutoff;
  }

  const candidates = indicatorDates.filter(
    (date) =>
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === 2026 &&
      date.getMonth() === monthIndex &&
      date <= today,
  );

  if (candidates.length) {
    return new Date(Math.max(...candidates.map((date) => date.getTime())));
  }

  if (today.getFullYear() === 2026 && today.getMonth() === monthIndex) return today;

  return new Date(2026, monthIndex + 1, 0);
}

export function projectBudget(params: {
  actual: number;
  budget: number;
  elapsedDays: number;
  daysInMonth: number;
  closedMonthly: readonly number[];
}): BudgetProjection {
  const { actual, budget, elapsedDays, daysInMonth, closedMonthly } = params;
  const safeElapsed = Math.max(1, Math.min(elapsedDays, daysInMonth));
  const remainingDays = Math.max(0, daysInMonth - safeElapsed);
  const elapsedShare = safeElapsed / daysInMonth;
  const expectedToDate = budget * elapsedShare;
  const curveGap = actual - expectedToDate;
  const dailyPace = actual > 0 ? actual / safeElapsed : null;
  const closedValues = closedMonthly.filter((value) => value > 0);
  const historicalExpenseAverage = closedValues.length
    ? sum(closedValues) / closedValues.length
    : null;
  const projected = dailyPace !== null ? dailyPace * daysInMonth : historicalExpenseAverage;
  const projectedDeviation = projected === null ? null : projected - budget;
  const projectedExecution = projected === null ? null : safeDivide(projected, budget);
  const remainingBudget = budget - actual;
  const allowedDaily = remainingDays > 0 ? remainingBudget / remainingDays : null;
  const paceAdjustment =
    allowedDaily !== null && dailyPace !== null && dailyPace > 0
      ? allowedDaily / dailyPace - 1
      : null;

  return {
    elapsedDays: safeElapsed,
    daysInMonth,
    remainingDays,
    elapsedShare,
    actual,
    budget,
    expectedToDate,
    curveGap,
    dailyPace,
    historicalExpenseAverage,
    projected,
    projectedDeviation,
    projectedExecution,
    remainingBudget,
    allowedDaily,
    paceAdjustment,
  };
}
