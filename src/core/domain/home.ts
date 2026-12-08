import { safeDivide, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { BudgetGroup, ExpenseGroup, Indicator, Revenue } from "@/types";
import { aggregateExpenses, filterManagerialExpenseGroups } from "./expenses";
import type { HealthStatus } from "./health";
import { indicatorSnapshot, solvencyPercentage } from "./indicators";
import type { MonthRange } from "./month-selection";
import { revenueTotal } from "./revenue";

export interface HomePeriodTotals {
  revenueTotal: number;
  expenseTotal: number;
  result: number;
  margin: number | null;
  hasRevenue: boolean;
}

export interface HomeIndicatorRow {
  id: string;
  name: string;
  value: number;
  normalized: number;
  status: HealthStatus;
}

export interface HomeBudgetSeries {
  budget: number[];
  actual: number[];
}

export function homePeriodTotals(params: {
  revenue: Revenue | null | undefined;
  expenseGroups: readonly ExpenseGroup[];
  range: MonthRange;
}): HomePeriodTotals {
  const monthlyRevenue = params.range.months.map((month) => revenueTotal(params.revenue, month));
  const monthlyExpenses = aggregateExpenses(
    filterManagerialExpenseGroups(params.expenseGroups, "all"),
    params.range,
    "actual",
  );
  const revenueTotalValue = sum(monthlyRevenue.filter((value) => value > 0));
  const expenseTotal = sum(monthlyExpenses);
  const result = revenueTotalValue - expenseTotal;
  const hasRevenue = revenueTotalValue > 0;

  return {
    revenueTotal: revenueTotalValue,
    expenseTotal,
    result,
    margin: hasRevenue ? safeDivide(result, revenueTotalValue) : null,
    hasRevenue,
  };
}

export function homeBudgetSeries(
  budgetGroups: readonly BudgetGroup[],
  range: MonthRange,
): HomeBudgetSeries {
  return {
    budget: range.months.map((month) => {
      const index = MONTHS.indexOf(month);

      return sum(budgetGroups.map((group) => Number(group.budget?.[index] || 0)));
    }),
    actual: range.months.map((month) => {
      const index = MONTHS.indexOf(month);

      return sum(budgetGroups.map((group) => Number(group.actual?.[index] || 0)));
    }),
  };
}

export function homeIndicatorStatus(
  indicator: Pick<Indicator, "id" | "min" | "max">,
  value: number,
): HealthStatus {
  const normalized =
    indicator.id === "solvency" ? (solvencyPercentage(value) ?? Number(value)) : Number(value);
  const good =
    indicator.id === "solvency"
      ? normalized >= 100
      : indicator.min !== null &&
        indicator.max !== null &&
        normalized >= indicator.min &&
        normalized <= indicator.max;

  if (good) return { key: "good", label: "Adequado" };

  const critical =
    indicator.id === "solvency"
      ? normalized < 80
      : (indicator.min !== null && normalized < indicator.min * 0.8) ||
        (indicator.max !== null && normalized > indicator.max * 1.2);

  if (critical) return { key: "critical", label: "Crítico" };

  return { key: "warning", label: "Atenção" };
}

export function homeIndicatorRows(indicators: readonly Indicator[]): HomeIndicatorRow[] {
  return indicators
    .map((indicator) => {
      const latest = indicatorSnapshot(indicator).latest;
      if (latest === null || latest === undefined || !Number.isFinite(Number(latest))) {
        return null;
      }

      const value = Number(latest);
      const normalized = indicator.id === "solvency" ? (solvencyPercentage(value) ?? value) : value;

      return {
        id: indicator.id,
        name: indicator.name,
        value,
        normalized,
        status: homeIndicatorStatus(indicator, value),
      };
    })
    .filter((row): row is HomeIndicatorRow => row !== null);
}
