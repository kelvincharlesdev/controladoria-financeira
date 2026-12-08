import {
  aggregateExpenses,
  buildDelinquencyRecords,
  buildDelinquencyMonthlySeries,
  filterManagerialExpenseGroups,
  homeBudgetSeries,
  homeIndicatorRows,
  homePeriodTotals,
  revenueTotal,
  selectMonthRange,
} from "@/core/domain";
import type { HomeBudgetSeries, HomeIndicatorRow, HomePeriodTotals } from "@/core/domain";
import { MONTHS, type AppData, type MonthName } from "@/types";

export interface HomeView {
  start: number;
  end: number;
  months: MonthName[];
  monthLabels: string[];
  monthCount: number;
  totals: HomePeriodTotals;
  revenueExpense: { revenue: number[]; expense: number[] };
  budgetActual: HomeBudgetSeries;
  indicators: HomeIndicatorRow[];
  delinquency: { returned: (number | null)[]; rate: (number | null)[] };
}

export function buildHomeView(
  data: Pick<AppData, "revenue" | "expenseGroups" | "budgetGroups" | "indicators" | "delinquency">,
  start: number,
  end: number,
): HomeView {
  const range = selectMonthRange(MONTHS, start, end);
  const totals = homePeriodTotals({
    revenue: data.revenue,
    expenseGroups: data.expenseGroups,
    range,
  });
  const monthlyRevenue = range.months.map((month) => revenueTotal(data.revenue, month));
  const monthlyExpenses = aggregateExpenses(
    filterManagerialExpenseGroups(data.expenseGroups, "all"),
    range,
    "actual",
  );
  const delinquencyMonthly = buildDelinquencyMonthlySeries(
    buildDelinquencyRecords(data.delinquency, range),
    range,
  );

  return {
    start: range.start,
    end: range.end,
    months: range.months,
    monthLabels: range.months.map((month) => month.slice(0, 3)),
    monthCount: range.months.length,
    totals,
    revenueExpense: { revenue: monthlyRevenue, expense: monthlyExpenses },
    budgetActual: homeBudgetSeries(data.budgetGroups, range),
    indicators: homeIndicatorRows(data.indicators).slice(0, 5),
    delinquency: {
      returned: delinquencyMonthly.map((point) => point.returned),
      rate: delinquencyMonthly.map((point) => point.rate),
    },
  };
}
