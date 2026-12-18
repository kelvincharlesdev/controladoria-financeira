import {
  aggregateExpenses,
  buildRevenueChannelRows,
  buildRevenueEquilibrium,
  buildRevenueExpenseComparison,
  expenseCategoryTotals,
  expenseDreOptions,
  expenseVolatility,
  filterManagerialExpenseGroups,
  linearTrend,
  movingAverage,
  revenueCompareHighlights,
  revenueCompareInsights,
  revenueComparePill,
  revenueHasTargets,
  revenueTotal,
  selectMonthRange,
} from "@/core/domain";
import type {
  RevenueChannelRow,
  RevenueCompareHighlights,
  RevenueCompareInsight,
  RevenueComparePill,
  RevenueEquilibrium,
  RevenueExpenseComparison,
} from "@/core/domain";
import { safeDivide, sum } from "@/core/format";
import { MONTHS, type AppData, type MonthName } from "@/types";

export interface RevenueExpensesFilters {
  start: number | null;
  end: number | null;
  dre: string;
}

export interface RevenueExpensesMonthOption {
  index: number;
  month: MonthName;
}

export type ExpenseInsightLevel = "good" | "warning" | "critical";
export type ExpenseInsightKind = "latest-change" | "trend" | "concentration" | "volatility";

export interface ExpenseInsightModel {
  kind: ExpenseInsightKind;
  level: ExpenseInsightLevel;
  change?: number;
  partial?: boolean;
  trend?: number;
  categories?: string[];
  share?: number;
  volatilityCategory?: string;
  volatilityRatio?: number;
}

export interface RevenueExpensesExecutive {
  comparableRevenue: number;
  expense: number;
  result: number;
  efficiency: number | null;
  pendingMonths: MonthName[];
  monthCount: number;
  partialMonth: MonthName | null;
  cutoffLabel: string | null;
  partialSuffix: string;
  revenueNote: string;
  expenseNote: string;
}

export interface RevenueExpensesView {
  start: number;
  end: number;
  months: MonthName[];
  monthOptions: RevenueExpensesMonthOption[];
  dreOptions: string[];
  dre: string;
  comparison: RevenueExpenseComparison;
  comparisonLabels: string[];
  highlights: RevenueCompareHighlights;
  pill: RevenueComparePill & { label: string };
  compareInsights: RevenueCompareInsight[];
  executive: RevenueExpensesExecutive;
  channels: RevenueChannelRow[];
  channelTotals: { revenue: number; hasTargets: boolean };
  expenseSeries: { months: string[]; actual: number[]; moving: number[] };
  expenseInsights: ExpenseInsightModel[];
  equilibrium: RevenueEquilibrium;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function resolveIndex(
  value: number | null,
  options: readonly RevenueExpensesMonthOption[],
  fallback: number,
): number {
  if (value === null) return fallback;

  return options.some((option) => option.index === value) ? value : fallback;
}

function pillLabel(pill: RevenueComparePill): string {
  switch (pill.kind) {
    case "awaiting":
      return `Aguardando faturamento de ${pill.month ?? ""}`;
    case "partial":
      return pill.partialLabel ?? "";
    case "accumulated-negative-latest-positive":
      return "Acumulado negativo · último mês positivo";
    case "accumulated-positive-latest-negative":
      return "Acumulado positivo · último mês negativo";
    case "accumulated-negative":
      return "Acumulado negativo";
    case "low":
      return "Eficiência acumulada baixa";
    case "positive":
      return "Eficiência acumulada positiva";
    case "unavailable":
      return "Aguardando base comparável";
  }
}

function partialContext(
  dataQuality: AppData["dataQuality"],
  months: readonly MonthName[],
): { partialMonth: MonthName | null; cutoffLabel: string | null; suffix: string } {
  const raw = dataQuality.baseCutoffDate;
  const cutoff = raw ? new Date(`${raw}T12:00:00`) : null;

  if (!cutoff || Number.isNaN(cutoff.getTime()) || cutoff.getFullYear() !== 2026) {
    return { partialMonth: null, cutoffLabel: null, suffix: "" };
  }

  const month = MONTHS[cutoff.getMonth()];
  if (!months.includes(month)) {
    return { partialMonth: null, cutoffLabel: null, suffix: "" };
  }

  const daysInMonth = new Date(2026, cutoff.getMonth() + 1, 0).getDate();
  if (cutoff.getDate() >= daysInMonth) {
    return { partialMonth: null, cutoffLabel: null, suffix: "" };
  }

  const cutoffLabel = `${pad2(cutoff.getDate())}/${pad2(cutoff.getMonth() + 1)}`;

  return { partialMonth: month, cutoffLabel, suffix: ` · ${month} parcial até ${cutoffLabel}` };
}

function partialMonthLabel(
  month: MonthName,
  context: { partialMonth: MonthName | null; cutoffLabel: string | null },
): string {
  return context.partialMonth === month && context.cutoffLabel
    ? `${month} · parcial até ${context.cutoffLabel}`
    : month;
}

export function buildRevenueExpensesView(
  data: Pick<AppData, "revenue" | "expenseGroups" | "budgetGroups" | "dataQuality">,
  activeMonths: readonly MonthName[],
  filters: RevenueExpensesFilters,
): RevenueExpensesView {
  const monthOptions = activeMonths.map((month, index) => ({ index, month }));
  const firstIndex = monthOptions[0]?.index ?? 0;
  const lastIndex = monthOptions.at(-1)?.index ?? firstIndex;
  const start = resolveIndex(filters.start, monthOptions, firstIndex);
  const end = resolveIndex(filters.end, monthOptions, lastIndex);
  const dreOptions = expenseDreOptions(filterManagerialExpenseGroups(data.expenseGroups, "all"));
  const dre = filters.dre === "all" || dreOptions.includes(filters.dre) ? filters.dre : "all";
  const range = selectMonthRange(activeMonths, start, end);
  const context = partialContext(data.dataQuality, range.months);

  const filteredGroups = filterManagerialExpenseGroups(data.expenseGroups, dre);
  const comparison = buildRevenueExpenseComparison({
    revenue: data.revenue,
    expenseGroups: data.expenseGroups,
    range,
    dre,
  });
  const highlights = revenueCompareHighlights({
    rows: comparison.rows,
    filteredGroups,
    range,
  });

  const latestMonth = comparison.rows.at(-1)?.month;
  const latestPartial = latestMonth ? partialMonthLabel(latestMonth, context) : "";
  const pill = revenueComparePill({
    rows: comparison.rows,
    comparableRows: comparison.comparableRows,
    totalRevenue: comparison.totalRevenue,
    latestPartialLabel: latestPartial,
  });

  const compareInsights = revenueCompareInsights({
    rows: comparison.rows,
    comparableRows: comparison.comparableRows,
    totalRevenue: comparison.totalRevenue,
    revenue: data.revenue,
  });

  const comparableMonths = range.months
    .map((month) => ({ month, revenue: revenueTotal(data.revenue, month) }))
    .filter((item) => item.revenue > 0);
  const comparableRevenue = sum(comparableMonths.map((item) => item.revenue));
  const expense = sum(aggregateExpenses(filteredGroups, range, "actual"));
  const result = comparableRevenue - expense;
  const efficiency = comparableRevenue > 0 ? safeDivide(result, comparableRevenue) : null;
  const pendingMonths = range.months.filter((month) => revenueTotal(data.revenue, month) <= 0);
  const lastComparable = comparableMonths.at(-1)?.month;
  const revenueNote = pendingMonths.length
    ? `Base comparável até ${lastComparable ?? "o último mês com faturamento"}; ${pendingMonths.join(", ")} aguardando faturamento${context.suffix}`
    : `${range.months.length} meses selecionados${context.suffix}`;
  const expenseNote = pendingMonths.length
    ? `Todo o período selecionado, incluindo despesas dos meses sem faturamento${context.suffix}`
    : `${range.months.length} meses selecionados${context.suffix}`;

  const channels = buildRevenueChannelRows(data.revenue, range);
  const channelRevenue = sum(channels.map((channel) => channel.revenue));

  const expenseActual = aggregateExpenses(filteredGroups, range, "actual");
  const expenseMoving = movingAverage(expenseActual);
  const categoryTotals = expenseCategoryTotals(filteredGroups, range);
  const topCategories = [...categoryTotals].sort((a, b) => b.total - a.total).slice(0, 3);
  const totalExpense = sum(expenseActual);
  const topShare = safeDivide(sum(topCategories.map((item) => item.total)), totalExpense);
  const latestChange =
    expenseActual.length > 1
      ? safeDivide(expenseActual.at(-1)! - expenseActual.at(-2)!, expenseActual.at(-2)!)
      : 0;
  const trend = linearTrend(expenseActual);
  const volatility = expenseVolatility(filteredGroups, range);
  const lastMonth = range.months.at(-1);
  const partialReading = context.partialMonth !== null && lastMonth === context.partialMonth;

  const hasDiagnostics = range.months.length > 0 && categoryTotals.length > 0;
  const expenseInsights: ExpenseInsightModel[] = [];

  if (hasDiagnostics) {
    expenseInsights.push(
      {
        kind: "latest-change",
        level: latestChange > 0.08 ? "critical" : latestChange > 0 ? "warning" : "good",
        change: latestChange,
        partial: partialReading,
      },
      {
        kind: "trend",
        level: trend > 0.05 ? "warning" : "good",
        trend,
      },
      {
        kind: "concentration",
        level: topShare > 0.55 ? "warning" : "good",
        categories: topCategories.map((item) => item.category),
        share: topShare,
      },
    );

    if (volatility) {
      expenseInsights.push({
        kind: "volatility",
        level: volatility.ratio > 0.5 ? "critical" : "warning",
        volatilityCategory: volatility.category,
        volatilityRatio: volatility.ratio,
      });
    }
  }

  const equilibrium = buildRevenueEquilibrium({
    revenue: data.revenue,
    expenseGroups: data.expenseGroups,
    budgetGroups: data.budgetGroups,
    asOf: data.dataQuality.baseCutoffDate ?? "",
  });

  return {
    start: range.start,
    end: range.end,
    months: range.months,
    monthOptions,
    dreOptions,
    dre,
    comparison,
    comparisonLabels: comparison.rows.map((row) => partialMonthLabel(row.month, context)),
    highlights,
    pill: { ...pill, label: pillLabel(pill) },
    compareInsights,
    executive: {
      comparableRevenue,
      expense,
      result,
      efficiency,
      pendingMonths,
      monthCount: range.months.length,
      partialMonth: context.partialMonth,
      cutoffLabel: context.cutoffLabel,
      partialSuffix: context.suffix,
      revenueNote,
      expenseNote,
    },
    channels,
    channelTotals: { revenue: channelRevenue, hasTargets: revenueHasTargets(data.revenue) },
    expenseSeries: {
      months: range.months,
      actual: expenseActual,
      moving: expenseMoving,
    },
    expenseInsights,
    equilibrium,
  };
}
