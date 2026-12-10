import { formatCurrency, safeDivide, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { BudgetGroup, ExpenseGroup, MonthName, Revenue } from "@/types";
import {
  aggregateExpenses,
  expenseCategoryTotals,
  filterManagerialExpenseGroups,
} from "./expenses";
import type { CategoryTotal, DreMonthlyGroup } from "./expenses";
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
      item.target !== null && item.target !== undefined && Math.abs(Number(item.target) || 0) > 0,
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

    return sum(filteredGroups.map((group) => Number(group.actual?.[monthIndex] || 0)));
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

export interface RevenueChannelRow extends RevenueChannelPeriod {
  share: number;
}

export function buildRevenueChannelRows(
  revenue: Revenue | null | undefined,
  range: MonthRange,
): RevenueChannelRow[] {
  const channels = revenueChannelsForRange(revenue, range);
  const totalRevenue = sum(channels.map((channel) => channel.revenue));

  return channels
    .map((channel) => ({
      ...channel,
      share: totalRevenue > 0 ? safeDivide(channel.revenue, totalRevenue) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export interface RevenueCompareHighlights {
  latestResult: number | null;
  latestComparableMonth: MonthName | null;
  topCategory: CategoryTotal | null;
  categoryConcentration: number | null;
  expenseEvolution: number | null;
  expenseEvolutionMonth: MonthName | null;
  expenseEvolutionPreviousMonth: MonthName | null;
  latestEfficiency: number | null;
  previousComparableMonth: MonthName | null;
  previousEfficiency: number | null;
  efficiencyDeltaPp: number | null;
}

export function revenueCompareHighlights(params: {
  rows: readonly RevenueExpenseRow[];
  filteredGroups: readonly (DreMonthlyGroup & { category: string })[];
  range: MonthRange;
}): RevenueCompareHighlights {
  const { rows, filteredGroups, range } = params;
  const comparableRows = rows.filter((row) => row.hasRevenue);
  const latestComparableRow = [...comparableRows].reverse()[0] ?? null;
  const latestComparableIndex = latestComparableRow ? rows.indexOf(latestComparableRow) : -1;
  const previousComparableRow =
    latestComparableIndex > 0
      ? ([...rows.slice(0, latestComparableIndex)].reverse().find((row) => row.hasRevenue) ?? null)
      : null;

  const categoryTotals = expenseCategoryTotals(filteredGroups, range);
  const totalExpenseSelected = sum(rows.map((row) => row.expense));
  const topCategory = [...categoryTotals].sort((a, b) => b.total - a.total)[0] ?? null;
  const categoryConcentration =
    topCategory && totalExpenseSelected > 0
      ? safeDivide(topCategory.total, totalExpenseSelected)
      : null;

  const latestExpenseRow = rows.at(-1) ?? null;
  const latestEfficiency = latestComparableRow?.operationalEfficiency ?? null;
  const previousEfficiency = previousComparableRow?.operationalEfficiency ?? null;

  return {
    latestResult: latestComparableRow
      ? latestComparableRow.revenue - latestComparableRow.expense
      : null,
    latestComparableMonth: latestComparableRow?.month ?? null,
    topCategory,
    categoryConcentration,
    expenseEvolution: latestExpenseRow?.expenseGrowth ?? null,
    expenseEvolutionMonth: latestExpenseRow?.month ?? null,
    expenseEvolutionPreviousMonth: latestExpenseRow?.previousMonth ?? null,
    latestEfficiency,
    previousComparableMonth: previousComparableRow?.month ?? null,
    previousEfficiency,
    efficiencyDeltaPp:
      latestEfficiency !== null && previousEfficiency !== null
        ? (latestEfficiency - previousEfficiency) * 100
        : null,
  };
}

export type RevenueInsightLevel = "good" | "warning" | "critical";
export type RevenueCompareInsightKind = "accumulated" | "latest" | "lowest" | "target" | "pending";

export interface RevenueCompareInsight {
  kind: RevenueCompareInsightKind;
  level: RevenueInsightLevel;
  month?: MonthName;
  revenue?: number;
  expense?: number;
  efficiency?: number;
  accumulatedEfficiency?: number;
  comparison?: number;
  targetGap?: number;
  pendingMonths?: MonthName[];
}

export function revenueCompareInsights(params: {
  rows: readonly RevenueExpenseRow[];
  comparableRows: readonly RevenueExpenseRow[];
  totalRevenue: number;
  revenue: Revenue | null | undefined;
}): RevenueCompareInsight[] {
  const { rows, comparableRows, totalRevenue, revenue } = params;
  const totalExpenseSelected = sum(rows.map((row) => row.expense));
  const accumulatedEfficiency =
    totalRevenue > 0 ? safeDivide(totalRevenue - totalExpenseSelected, totalRevenue) : null;
  const latestComparableRow = [...comparableRows].reverse()[0] ?? null;
  const efficiencyRows = comparableRows.filter((row) => row.operationalEfficiency !== null);
  const lowestEfficiency =
    [...efficiencyRows].sort(
      (a, b) => (a.operationalEfficiency ?? 0) - (b.operationalEfficiency ?? 0),
    )[0] ?? null;
  const hasTargets = revenueHasTargets(revenue);
  const targetComparableRows = hasTargets
    ? comparableRows.filter((row) => revenueTarget(revenue, row.month) !== null)
    : [];
  const targetGap = hasTargets
    ? sum(targetComparableRows.map((row) => row.revenue - (revenueTarget(revenue, row.month) ?? 0)))
    : null;
  const pendingMonths = rows.filter((row) => !row.hasRevenue).map((row) => row.month);

  const insights: RevenueCompareInsight[] = [];

  if (accumulatedEfficiency !== null) {
    insights.push({
      kind: "accumulated",
      level:
        accumulatedEfficiency < 0 ? "critical" : accumulatedEfficiency < 0.15 ? "warning" : "good",
      accumulatedEfficiency,
      comparison: totalRevenue - totalExpenseSelected,
    });
  }

  if (latestComparableRow) {
    insights.push({
      kind: "latest",
      level: latestComparableRow.revenue - latestComparableRow.expense >= 0 ? "good" : "critical",
      month: latestComparableRow.month,
      revenue: latestComparableRow.revenue,
      expense: latestComparableRow.expense,
      efficiency: latestComparableRow.operationalEfficiency ?? 0,
    });
  }

  if (
    lowestEfficiency &&
    latestComparableRow &&
    lowestEfficiency.month !== latestComparableRow.month
  ) {
    insights.push({
      kind: "lowest",
      level: (lowestEfficiency.operationalEfficiency ?? 0) < 0 ? "critical" : "warning",
      month: lowestEfficiency.month,
      efficiency: lowestEfficiency.operationalEfficiency ?? 0,
    });
  }

  if (targetComparableRows.length && targetGap !== null && targetGap !== 0) {
    insights.push({
      kind: "target",
      level: targetGap >= 0 ? "good" : "warning",
      targetGap,
    });
  }

  if (pendingMonths.length) {
    insights.push({ kind: "pending", level: "warning", pendingMonths });
  }

  return insights;
}

export type RevenueComparePillKind =
  | "awaiting"
  | "partial"
  | "accumulated-negative-latest-positive"
  | "accumulated-positive-latest-negative"
  | "accumulated-negative"
  | "low"
  | "positive"
  | "unavailable";

export interface RevenueComparePill {
  level: RevenueInsightLevel;
  kind: RevenueComparePillKind;
  month?: MonthName;
  partialLabel?: string;
}

export function revenueComparePill(params: {
  rows: readonly RevenueExpenseRow[];
  comparableRows: readonly RevenueExpenseRow[];
  totalRevenue: number;
  latestPartialLabel: string;
}): RevenueComparePill {
  const { rows, comparableRows, totalRevenue, latestPartialLabel } = params;
  const latestRow = rows.at(-1);
  const latestComparableRow = [...comparableRows].reverse()[0] ?? null;
  const totalExpenseSelected = sum(rows.map((row) => row.expense));
  const accumulatedEff =
    totalRevenue > 0 ? safeDivide(totalRevenue - totalExpenseSelected, totalRevenue) : null;
  const latestEff = latestComparableRow?.operationalEfficiency ?? null;

  if (latestRow && !latestRow.hasRevenue) {
    return { level: "warning", kind: "awaiting", month: latestRow.month };
  }

  if (latestRow && latestRow.hasRevenue && latestPartialLabel !== latestRow.month) {
    return { level: "warning", kind: "partial", partialLabel: latestPartialLabel };
  }

  if (accumulatedEff !== null && latestEff !== null) {
    if (accumulatedEff < 0 && latestEff >= 0) {
      return { level: "warning", kind: "accumulated-negative-latest-positive" };
    }
    if (accumulatedEff >= 0 && latestEff < 0) {
      return { level: "critical", kind: "accumulated-positive-latest-negative" };
    }
    if (accumulatedEff < 0) {
      return { level: "critical", kind: "accumulated-negative" };
    }
    if (accumulatedEff < 0.15) {
      return { level: "warning", kind: "low" };
    }

    return { level: "good", kind: "positive" };
  }

  return { level: "warning", kind: "unavailable" };
}

export interface RevenueEquilibriumMonth {
  month: MonthName;
  index: number;
  revenue: number;
  expense: number;
  target: number | null;
  budget: number;
}

export interface RevenueEquilibriumFuture {
  month: MonthName;
  index: number;
  forecast: number | null;
  required: number | null;
  target: number | null;
  budget: number;
}

export interface RevenueEquilibriumDaily {
  labels: string[];
  budget: (number | null)[];
  actual: (number | null)[];
  forecast: (number | null)[];
  required: (number | null)[];
}

export interface RevenueEquilibrium {
  currentMonth: MonthName;
  currentIndex: number;
  daysInMonth: number;
  elapsedDays: number;
  remainingDays: number;
  realized: number;
  forecast: number | null;
  target: number | null;
  budget: number;
  budgetGap: number | null;
  accumulatedActual: number;
  projectedResult: number | null;
  projectedDeficit: number;
  requiredRevenue: number;
  historicalLabel: string;
  future: RevenueEquilibriumFuture[];
  daily: RevenueEquilibriumDaily;
  targetReading: string;
  futureSummary: string;
}

function currentMonthIndex(asOf: string, rows: readonly RevenueEquilibriumMonth[]): number {
  const parsed = new Date(`${asOf}T12:00:00`);
  const active = rows.filter((row) => row.revenue > 0 || row.expense > 0);

  if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() === 2026) {
    return Math.max(0, Math.min(11, parsed.getMonth()));
  }

  return active.length ? active[active.length - 1].index : 11;
}

export function buildRevenueEquilibrium(params: {
  revenue: Revenue | null | undefined;
  expenseGroups: readonly ExpenseGroup[];
  budgetGroups: readonly BudgetGroup[];
  asOf: string;
}): RevenueEquilibrium {
  const { revenue, expenseGroups, budgetGroups, asOf } = params;
  const managerialGroups = filterManagerialExpenseGroups(expenseGroups, "all");
  const rows: RevenueEquilibriumMonth[] = MONTHS.map((month, index) => ({
    month,
    index,
    revenue: revenueTotal(revenue, month),
    expense: sum(managerialGroups.map((group) => Number(group.actual?.[index] || 0))),
    target: revenueTarget(revenue, month),
    budget: sum(budgetGroups.map((group) => Number(group.budget?.[index] || 0))),
  }));

  const index = currentMonthIndex(asOf, rows);
  const row = rows[index];
  const month = row.month;
  const daysInMonth = new Date(2026, index + 1, 0).getDate();
  const parsedAsOf = new Date(`${asOf}T12:00:00`);
  const cutoffDay =
    !Number.isNaN(parsedAsOf.getTime()) &&
    parsedAsOf.getFullYear() === 2026 &&
    parsedAsOf.getMonth() === index
      ? parsedAsOf.getDate()
      : daysInMonth;
  const elapsedDays = Math.max(1, Math.min(daysInMonth, cutoffDay));
  const remainingDays = Math.max(0, daysInMonth - elapsedDays);

  const complete = rows.slice(0, index).filter((item) => item.revenue > 0);
  const historicAverage = complete.length
    ? sum(complete.map((item) => item.revenue)) / complete.length
    : null;
  const recent = complete.slice(-Math.min(3, complete.length));
  const recentAverage = recent.length
    ? sum(recent.map((item) => item.revenue)) / recent.length
    : null;
  const historicalBase =
    historicAverage === null
      ? null
      : 0.4 * historicAverage + 0.6 * (recentAverage ?? historicAverage);
  const pace = row.revenue > 0 ? row.revenue / elapsedDays : null;
  const runRate = pace === null ? null : pace * daysInMonth;
  const observedWeight =
    historicalBase === null ? 1 : Math.min(0.7, (0.7 * elapsedDays) / daysInMonth);
  const forecast =
    historicalBase === null
      ? runRate
      : pace === null
        ? historicalBase
        : Math.max(
            row.revenue,
            observedWeight * (runRate ?? 0) + (1 - observedWeight) * historicalBase,
          );
  const target = row.target;
  const budgetGap = forecast !== null && target !== null ? forecast - target : null;

  const priorResult = sum(rows.slice(0, index).map((item) => item.revenue - item.expense));
  const projectedResult = forecast === null ? null : priorResult + forecast - row.budget;
  const deficitBeforeCurrent = Math.max(0, -priorResult);
  const requiredRevenue = row.budget + deficitBeforeCurrent / (12 - index);
  const accumulatedActual = sum(
    rows.slice(0, index + 1).map((item) => item.revenue - item.expense),
  );
  const projectedDeficit = Math.max(0, -(projectedResult ?? accumulatedActual));

  const futureTrendWeight = Math.min(0.6, elapsedDays / daysInMonth);
  const futureForecast =
    historicalBase === null
      ? forecast
      : forecast === null
        ? historicalBase
        : (1 - futureTrendWeight) * historicalBase + futureTrendWeight * forecast;

  let remainingNeed = projectedResult === null ? null : Math.max(0, -projectedResult);
  const future: RevenueEquilibriumFuture[] = rows.slice(index + 1).map((item) => {
    const remainingMonths = 12 - item.index;
    const required = remainingNeed === null ? null : item.budget + remainingNeed / remainingMonths;
    const projected = futureForecast;

    if (remainingNeed !== null && projected !== null) {
      remainingNeed = Math.max(0, remainingNeed - (projected - item.budget));
    }

    return {
      month: item.month,
      index: item.index,
      forecast: projected,
      required,
      target: item.target,
      budget: item.budget,
    };
  });
  const historicalLabel = complete.length
    ? `${complete.length} meses fechados (jan–${complete[complete.length - 1].month})`
    : "Histórico insuficiente";

  const labels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1).padStart(2, "0"));
  const daily: RevenueEquilibriumDaily = {
    labels,
    budget: labels.map((_, i) => (target === null ? null : (target * (i + 1)) / daysInMonth)),
    actual: labels.map((_, i) =>
      row.revenue > 0 && i < elapsedDays ? (row.revenue * (i + 1)) / elapsedDays : null,
    ),
    forecast: labels.map((_, i) =>
      forecast !== null && i >= elapsedDays - 1
        ? row.revenue +
          ((forecast - row.revenue) * (i + 1 - elapsedDays)) / Math.max(1, remainingDays)
        : null,
    ),
    required: labels.map((_, i) => (requiredRevenue * (i + 1)) / daysInMonth),
  };

  const targetReading =
    budgetGap === null
      ? "Não é possível comparar sem faturamento informado e meta orçamentária."
      : budgetGap >= 0
        ? `A projeção supera a meta orçamentária do mês em ${formatCurrency(budgetGap)}.`
        : `A projeção fica ${formatCurrency(-budgetGap)} abaixo da meta orçamentária do mês.`;
  const futureSummary = future.length
    ? future
        .map(
          (item) =>
            `${item.month}: vender ${item.required === null ? "valor indisponível" : formatCurrency(item.required)}; projeção histórica ${item.forecast === null ? "indisponível" : formatCurrency(item.forecast)}`,
        )
        .join(" · ")
    : "Não há meses posteriores no ano.";

  return {
    currentMonth: month,
    currentIndex: index,
    daysInMonth,
    elapsedDays,
    remainingDays,
    realized: row.revenue,
    forecast,
    target,
    budget: row.budget,
    budgetGap,
    accumulatedActual,
    projectedResult,
    projectedDeficit,
    requiredRevenue,
    historicalLabel,
    future,
    daily,
    targetReading,
    futureSummary,
  };
}
