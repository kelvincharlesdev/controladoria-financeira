import { normalizeText, safeDivide, sum } from "@/core/format";
import { MONTHS, type MonthName } from "@/types";

import type { BudgetGroup, ExpenseGroup } from "@/types";
import { groupActualForRange, isManagerialExpenseCategory, selectedMonthValues } from "./expenses";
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
  const explicitCutoff = baseCutoffDate ? new Date(`${baseCutoffDate}T12:00:00`) : null;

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

export interface BudgetGroupMonth {
  month: MonthName;
  actual: number;
  budget: number;
  deviation: number;
  execution: number;
}

export interface BudgetCategoryContribution {
  category: string;
  total: number;
  latest: number;
  previous: number;
}

export interface BudgetGroupMetrics {
  dre: string;
  category: string;
  budget: number;
  actual: number;
  deviation: number;
  execution: number;
  monthsOver: number;
  monthly: BudgetGroupMonth[];
  categories: BudgetCategoryContribution[];
}

function singleMonthRange(monthIndex: number): MonthRange {
  return { start: monthIndex, end: monthIndex, months: [MONTHS[monthIndex]] };
}

function executionFor(actual: number, budget: number): number {
  return budget > 0 ? actual / budget : actual > 0 ? Infinity : 0;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function parseAsOf(asOf: string): Date | null {
  const parsed = new Date(`${asOf}T12:00:00`);

  if (Number.isNaN(parsed.getTime()) || parsed.getFullYear() !== 2026) return null;

  return parsed;
}

function formatCutoffDate(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function buildBudgetGroupMetrics(
  groups: readonly BudgetGroup[],
  expenseGroups: readonly ExpenseGroup[],
  range: MonthRange,
): BudgetGroupMetrics[] {
  const lastMonth = range.months.at(-1);
  const lastIndex = lastMonth ? MONTHS.indexOf(lastMonth) : -1;
  const previousIndex = lastIndex > 0 ? lastIndex - 1 : null;

  return groups.map((group) => {
    const monthly = range.months.map((month) => {
      const monthIndex = MONTHS.indexOf(month);
      const actual = groupActualForRange(
        expenseGroups,
        group.category,
        singleMonthRange(monthIndex),
      );
      const budget = effectiveBudgetForGroup(group, monthIndex);

      return {
        month,
        actual,
        budget,
        deviation: actual - budget,
        execution: executionFor(actual, budget),
      };
    });

    const budget = sum(monthly.map((item) => item.budget));
    const actual = sum(monthly.map((item) => item.actual));
    const key = normalizeText(group.category);
    const categories = expenseGroups
      .filter((item) => normalizeText(item.dre) === key && isManagerialExpenseCategory(item))
      .map((item) => ({
        category: item.category,
        total: sum(selectedMonthValues(item, range, "actual")),
        latest: lastIndex >= 0 ? Number(item.actual?.[lastIndex] || 0) : 0,
        previous: previousIndex !== null ? Number(item.actual?.[previousIndex] || 0) : 0,
      }))
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total);

    return {
      dre: group.dre,
      category: group.category,
      budget,
      actual,
      deviation: actual - budget,
      execution: executionFor(actual, budget),
      monthsOver: monthly.filter((item) => item.deviation > 0).length,
      monthly,
      categories,
    };
  });
}

export interface BudgetCurveGroup {
  name: string;
  actual: number;
  budget: number;
  projected: number;
  expectedToDate: number;
  gap: number;
  projectedGap: number;
  level: "critical" | "warning";
}

export function buildBudgetCurveGroups(params: {
  groups: readonly BudgetGroup[];
  expenseGroups: readonly ExpenseGroup[];
  monthIndex: number;
  elapsedDays: number;
  daysInMonth: number;
  maxRisks?: number;
}): BudgetCurveGroup[] {
  const { groups, expenseGroups, monthIndex, elapsedDays, daysInMonth, maxRisks = 4 } = params;
  const dayShare = daysInMonth > 0 ? elapsedDays / daysInMonth : 0;

  const rows = groups
    .map((group) => {
      const actual = groupActualForRange(
        expenseGroups,
        group.category,
        singleMonthRange(monthIndex),
      );
      const budget = effectiveBudgetForGroup(group, monthIndex);
      const projected = elapsedDays > 0 ? (actual / elapsedDays) * daysInMonth : actual;
      const expectedToDate = budget * dayShare;

      return {
        name: group.category,
        actual,
        budget,
        projected,
        expectedToDate,
        gap: actual - expectedToDate,
        projectedGap: projected - budget,
      };
    })
    .filter((item) => item.budget > 0 || item.actual > 0)
    .sort((a, b) => b.projectedGap - a.projectedGap);

  return rows
    .filter((item) => item.projectedGap > 0)
    .slice(0, maxRisks)
    .map((item) => ({
      ...item,
      level: item.budget > 0 && item.projectedGap / item.budget <= 0.15 ? "warning" : "critical",
    }));
}

export type BudgetProjectionInsightKind = "awaiting-history" | "over-critical" | "over" | "within";

export interface BudgetProjectionInsight {
  kind: BudgetProjectionInsightKind;
  level: "good" | "warning" | "critical";
  projected: number | null;
  projectedExecution: number | null;
  allowedDaily: number | null;
  reduction: number | null;
  remainingDays: number;
}

export interface BudgetProjectionDaily {
  labels: string[];
  expected: (number | null)[];
  actual: (number | null)[];
  projected: (number | null)[];
}

export interface BudgetProjectionView {
  visible: boolean;
  month: MonthName | null;
  monthIndex: number | null;
  cutoffLabel: string | null;
  elapsedDays: number;
  daysInMonth: number;
  remainingDays: number;
  actual: number;
  budget: number;
  projection: BudgetProjection | null;
  historicalExpenseAverage: number | null;
  closedMonthCount: number;
  projectionBasis: string;
  elapsedShare: number;
  curveGap: number;
  remainingBudget: number;
  daily: BudgetProjectionDaily | null;
  insight: BudgetProjectionInsight | null;
  groups: BudgetCurveGroup[];
  emptyGroups: boolean;
}

const EMPTY_PROJECTION_VIEW: BudgetProjectionView = {
  visible: false,
  month: null,
  monthIndex: null,
  cutoffLabel: null,
  elapsedDays: 0,
  daysInMonth: 0,
  remainingDays: 0,
  actual: 0,
  budget: 0,
  projection: null,
  historicalExpenseAverage: null,
  closedMonthCount: 0,
  projectionBasis: "",
  elapsedShare: 0,
  curveGap: 0,
  remainingBudget: 0,
  daily: null,
  insight: null,
  groups: [],
  emptyGroups: false,
};

export function buildBudgetProjection(params: {
  budgetGroups: readonly BudgetGroup[];
  expenseGroups: readonly ExpenseGroup[];
  range: MonthRange;
  activeMonthCount: number;
  asOf: string;
}): BudgetProjectionView {
  const { budgetGroups, expenseGroups, range, activeMonthCount, asOf } = params;

  if (range.months.length !== 1 || range.start !== range.end) return EMPTY_PROJECTION_VIEW;

  const month = range.months[0];
  const monthIndex = MONTHS.indexOf(month);
  const cutoff = parseAsOf(asOf);
  const currentIndex = cutoff ? cutoff.getMonth() : Math.max(0, Math.min(11, activeMonthCount - 1));

  if (monthIndex !== currentIndex) return EMPTY_PROJECTION_VIEW;

  const daysInMonth = budgetDaysInMonth(monthIndex);
  const cutoffDate =
    cutoff && cutoff.getMonth() === monthIndex ? cutoff : new Date(2026, monthIndex + 1, 0);
  const elapsedDays = Math.max(1, Math.min(cutoffDate.getDate(), daysInMonth));
  const budget = sum(budgetGroups.map((group) => effectiveBudgetForGroup(group, monthIndex)));

  if (budget <= 0) return EMPTY_PROJECTION_VIEW;

  const actual = sum(
    budgetGroups.map((group) =>
      groupActualForRange(expenseGroups, group.category, singleMonthRange(monthIndex)),
    ),
  );
  const closedMonthly: number[] = [];

  for (let index = 0; index < monthIndex; index++) {
    const value = sum(
      budgetGroups.map((group) =>
        groupActualForRange(expenseGroups, group.category, singleMonthRange(index)),
      ),
    );

    if (value > 0) closedMonthly.push(value);
  }

  const projection = projectBudget({
    actual,
    budget,
    elapsedDays,
    daysInMonth,
    closedMonthly,
  });
  const elapsedShare = elapsedDays / daysInMonth;
  const curveGap = actual - budget * elapsedShare;
  const remainingBudget = budget - actual;
  const cutoffLabel = formatCutoffDate(cutoffDate);
  const projectionBasis =
    projection.dailyPace !== null
      ? `ritmo observado até ${cutoffLabel}`
      : projection.historicalExpenseAverage !== null
        ? `média de ${closedMonthly.length} mês(es) fechado(s)`
        : "sem base histórica suficiente";

  const labels = Array.from({ length: daysInMonth }, (_, index) => pad2(index + 1));
  const expected = labels.map((_, index) => (budget * (index + 1)) / daysInMonth);
  const actualCurve = labels.map((_, index) =>
    index < elapsedDays ? (actual * (index + 1)) / elapsedDays : null,
  );
  let daily: BudgetProjectionDaily | null = null;

  if (projection.projected !== null) {
    const projected = labels.map((_, index) =>
      index < elapsedDays ? null : (projection.projected! * (index + 1)) / daysInMonth,
    );

    if (elapsedDays > 0 && elapsedDays < daysInMonth) {
      projected[elapsedDays - 1] = actual;
    }

    daily = { labels, expected, actual: actualCurve, projected };
  }

  let insight: BudgetProjectionInsight;

  if (projection.projected === null) {
    insight = {
      kind: "awaiting-history",
      level: "warning",
      projected: null,
      projectedExecution: null,
      allowedDaily: projection.allowedDaily,
      reduction: null,
      remainingDays: projection.remainingDays,
    };
  } else if (projection.projectedDeviation !== null && projection.projectedDeviation > 0) {
    const overCritical =
      projection.projectedExecution !== null && projection.projectedExecution > 1.08;
    const reduction =
      projection.paceAdjustment !== null && projection.paceAdjustment < 0
        ? Math.abs(projection.paceAdjustment)
        : 0;

    insight = {
      kind: overCritical ? "over-critical" : "over",
      level: overCritical ? "critical" : "warning",
      projected: projection.projected,
      projectedExecution: projection.projectedExecution,
      allowedDaily: projection.allowedDaily,
      reduction: reduction > 0 ? reduction : null,
      remainingDays: projection.remainingDays,
    };
  } else {
    insight = {
      kind: "within",
      level: "good",
      projected: projection.projected,
      projectedExecution: projection.projectedExecution,
      allowedDaily: projection.allowedDaily,
      reduction: null,
      remainingDays: projection.remainingDays,
    };
  }

  const groups = buildBudgetCurveGroups({
    groups: budgetGroups,
    expenseGroups,
    monthIndex,
    elapsedDays,
    daysInMonth,
    maxRisks: 4,
  });

  return {
    visible: true,
    month,
    monthIndex,
    cutoffLabel,
    elapsedDays,
    daysInMonth,
    remainingDays: projection.remainingDays,
    actual,
    budget,
    projection,
    historicalExpenseAverage: projection.historicalExpenseAverage,
    closedMonthCount: closedMonthly.length,
    projectionBasis,
    elapsedShare,
    curveGap,
    remainingBudget,
    daily,
    insight,
    groups,
    emptyGroups: groups.length === 0,
  };
}

export type BudgetDeviationInsightKind =
  "accumulated" | "worst-pressure" | "latest-over" | "financial";

export interface BudgetDeviationInsight {
  kind: BudgetDeviationInsightKind;
  level: "good" | "warning" | "critical";
  execution?: number;
  totalActual?: number;
  totalBudget?: number;
  group?: string;
  deviation?: number;
  monthsOver?: number;
  monthCount?: number;
  drivers?: string[];
  latestMonth?: MonthName;
  latestActual?: number;
  latestBudget?: number;
  latestExecution?: number;
}

export function budgetDeviationInsights(params: {
  metrics: readonly BudgetGroupMetrics[];
  range: MonthRange;
}): BudgetDeviationInsight[] {
  const { metrics, range } = params;
  const totalActual = sum(metrics.map((item) => item.actual));
  const totalBudget = sum(metrics.map((item) => item.budget));
  const deviation = safeDivide(totalActual - totalBudget, totalBudget);
  const items: BudgetDeviationInsight[] = [
    {
      kind: "accumulated",
      level: deviation > 0.08 ? "critical" : deviation > 0 ? "warning" : "good",
      execution: safeDivide(totalActual, totalBudget),
      totalActual,
      totalBudget,
    },
  ];

  const worst = metrics
    .filter((item) => item.deviation > 0)
    .sort((a, b) => b.deviation - a.deviation)[0];

  if (worst) {
    items.push({
      kind: "worst-pressure",
      level: worst.execution > 1.25 ? "critical" : "warning",
      group: worst.category,
      deviation: worst.deviation,
      execution: worst.execution,
      monthsOver: worst.monthsOver,
      monthCount: range.months.length,
      drivers: worst.categories.slice(0, 3).map((item) => item.category),
    });
  }

  const latestMonth = range.months.at(-1);
  const latestOver = metrics
    .map((item) => ({ metrics: item, latest: item.monthly.at(-1) }))
    .filter((entry) => entry.latest !== undefined && entry.latest.deviation > 0)
    .sort((a, b) => (b.latest?.deviation ?? 0) - (a.latest?.deviation ?? 0))[0];

  if (latestMonth && latestOver?.latest) {
    items.push({
      kind: "latest-over",
      level: latestOver.latest.execution > 1.25 ? "critical" : "warning",
      group: latestOver.metrics.category,
      latestMonth,
      latestActual: latestOver.latest.actual,
      latestBudget: latestOver.latest.budget,
      latestExecution: latestOver.latest.execution,
      execution: latestOver.latest.execution,
    });
  }

  const financial = metrics.find((item) => normalizeText(item.category).includes("financeiras"));

  if (financial) items.push({ kind: "financial", level: "good" });

  return items;
}

export type BudgetPrioritySuffix = "vendas" | "financeiras" | "administrativas" | null;

export interface BudgetPriorityDriver {
  category: string;
  total: number;
}

export interface BudgetPriority {
  category: string;
  deviation: number;
  execution: number;
  monthsOver: number;
  monthCount: number;
  recurring: boolean;
  level: "critical" | "warning";
  drivers: BudgetPriorityDriver[];
  suffix: BudgetPrioritySuffix;
  latestDeviation: number | null;
}

export function budgetActionPriorities(params: {
  metrics: readonly BudgetGroupMetrics[];
  range: MonthRange;
}): BudgetPriority[] {
  const { metrics, range } = params;
  const monthCount = range.months.length;

  return metrics
    .filter((item) => item.deviation > 0)
    .sort((a, b) => b.deviation - a.deviation)
    .slice(0, 4)
    .map((item) => {
      const normalized = normalizeText(item.category);
      const suffix: BudgetPrioritySuffix = normalized.includes("vendas")
        ? "vendas"
        : normalized.includes("financeiras")
          ? "financeiras"
          : normalized.includes("administrativas")
            ? "administrativas"
            : null;
      const latest = item.monthly.at(-1);

      return {
        category: item.category,
        deviation: item.deviation,
        execution: item.execution,
        monthsOver: item.monthsOver,
        monthCount,
        recurring: item.monthsOver >= Math.ceil(monthCount / 2),
        level: item.execution > 1.25 ? "critical" : "warning",
        drivers: item.categories.slice(0, 3).map((category) => ({
          category: category.category,
          total: category.total,
        })),
        suffix,
        latestDeviation: latest ? latest.deviation : null,
      };
    });
}
