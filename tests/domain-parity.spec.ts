import { describe, expect, it } from "vitest";

import {
  buildBudgetSeries,
  buildDelinquencyMonthlySeries,
  buildDelinquencyRecords,
  buildManagerialMonthlySeries,
  buildRevenueExpenseComparison,
  delinquencyRisk,
  delinquencyTotals,
  evaluateDebtHealth,
  filterManagerialExpenseGroups,
  aggregateExpenses,
  indicatorTargetStatus,
  isFinancingCashMovement,
  isManagerialExpenseCategory,
  pricingForRange,
  projectBudget,
  revenueChannelsForRange,
  revenueHasTargets,
  revenueTarget,
  revenueTotal,
  recurringDelinquencyCreditors,
  aggregateDelinquencyCreditors,
  selectMonthRange,
} from "@/core/domain";
import type {
  BudgetGroup,
  Delinquency,
  ExpenseGroup,
  MonthName,
  Revenue,
} from "@/types";

import { expectDeepClose, loadSyntheticGolden } from "./helpers/golden";

interface DomainGolden {
  activeMonths: MonthName[];
  revenue: Revenue;
  expenseGroups: ExpenseGroup[];
  budgetGroups: BudgetGroup[];
  delinquency: Delinquency;
  expected: {
    ranges: { firstTwo: MonthName[]; reversed: MonthName[] };
    expenses: { aggregateManagerial: number[]; financingExcluded: boolean; retainedInterest: boolean };
    revenue: {
      total: number;
      target: number;
      hasTargets: boolean;
      channelRevenue: number;
      channelTarget: number;
      channelDifference: number;
      channelAttainment: number;
      comparisonRatio: number;
      comparisonEfficiency: number;
      comparisonTotalRevenue: number;
      comparisonTotalExpense: number;
    };
    budget: {
      actualMonthly: number[];
      budgetMonthly: number[];
      totalActual: number;
      totalBudget: number;
      deviation: number;
      execution: number;
      latestDeviation: number;
    };
    projection: {
      dailyPace: number;
      projected: number;
      projectedDeviation: number;
      projectedExecution: number;
      remainingBudget: number;
      remainingDays: number;
      allowedDaily: number;
      paceAdjustment: number;
    };
    delinquency: {
      monthlyDeposited: (number | null)[];
      monthlyReturned: (number | null)[];
      monthlyRate: (number | null)[];
      aggregate: {
        name: string;
        deposited: number;
        returned: number;
        monthsWithReturns: number;
        rate: number;
      }[];
      recurringCount: number;
      totalDeposited: number;
      totalReturned: number;
      totalRate: number;
    };
    pricing: { laborTotal: number; laborAverage: number; otherTotal: number; otherAverage: number };
    debt: {
      totalExpenses: number;
      investments: number;
      loanPrincipal: number;
      loanInterest: number;
      debtService: number;
      generationBeforeInvestments: number;
      generationBeforeDebt: number;
      debtPressure: number;
      debtCoverage: number;
    };
    health: {
      indicatorInRange: { key: string; label: string };
      indicatorFarBelow: { key: string; label: string };
      indicatorNearBelow: { key: string; label: string };
      riskAttention: { key: string; label: string };
      pressure: number;
      coverage: number;
      healthy: boolean;
      warning: boolean;
      newDebtEligible: boolean;
      weakMonths: MonthName[];
      status: { key: string; label: string };
    };
  };
}

describe("domain synthetic parity", () => {
  const golden = loadSyntheticGolden<DomainGolden>("domain.synthetic.json");
  const expected = golden.expected;
  const range = selectMonthRange(golden.activeMonths, 0, 0);

  it("selects ranges like the legacy slice", () => {
    expect(selectMonthRange(golden.activeMonths, 0, 1).months).toEqual(expected.ranges.firstTwo);
    expect(selectMonthRange(golden.activeMonths, 2, 0).months).toEqual(expected.ranges.reversed);
  });

  it("aggregates managerial expenses", () => {
    const filtered = filterManagerialExpenseGroups(golden.expenseGroups);

    expect(aggregateExpenses(filtered, range, "actual")).toEqual(
      expected.expenses.aggregateManagerial,
    );
    expect(isFinancingCashMovement("Pagamento de Empréstimos")).toBe(
      expected.expenses.financingExcluded,
    );
    expect(isManagerialExpenseCategory({ category: "Juros sobre Empréstimos" })).toBe(
      expected.expenses.retainedInterest,
    );
  });

  it("matches revenue and comparison outputs", () => {
    const channels = revenueChannelsForRange(golden.revenue, range);
    const comparison = buildRevenueExpenseComparison({
      revenue: golden.revenue,
      expenseGroups: golden.expenseGroups,
      range,
    });

    expect(revenueTotal(golden.revenue, "Janeiro")).toBe(expected.revenue.total);
    expect(revenueTarget(golden.revenue, "Janeiro")).toBe(expected.revenue.target);
    expect(revenueHasTargets(golden.revenue)).toBe(expected.revenue.hasTargets);
    expect(channels[0].revenue).toBe(expected.revenue.channelRevenue);
    expect(channels[0].target).toBe(expected.revenue.channelTarget);
    expect(channels[0].difference).toBe(expected.revenue.channelDifference);
    expectDeepClose(channels[0].attainment, expected.revenue.channelAttainment);
    expectDeepClose(comparison.ratio, expected.revenue.comparisonRatio);
    expectDeepClose(comparison.rows[0].operationalEfficiency, expected.revenue.comparisonEfficiency);
    expect(comparison.totalRevenue).toBe(expected.revenue.comparisonTotalRevenue);
    expect(comparison.totalExpenseComparable).toBe(expected.revenue.comparisonTotalExpense);
  });

  it("matches budget series and projection", () => {
    const series = buildBudgetSeries({
      budgetGroups: golden.budgetGroups,
      expenseGroups: golden.expenseGroups,
      range,
    });
    const projection = projectBudget({
      actual: series.latestActual,
      budget: series.latestBudget,
      elapsedDays: 10,
      daysInMonth: 31,
      closedMonthly: [],
    });

    expect(series.actualMonthly).toEqual(expected.budget.actualMonthly);
    expect(series.budgetMonthly).toEqual(expected.budget.budgetMonthly);
    expect(series.totalActual).toBe(expected.budget.totalActual);
    expect(series.totalBudget).toBe(expected.budget.totalBudget);
    expect(series.deviation).toBe(expected.budget.deviation);
    expectDeepClose(series.execution, expected.budget.execution);
    expectDeepClose(series.latestDeviation, expected.budget.latestDeviation);
    expectDeepClose(projection.dailyPace, expected.projection.dailyPace);
    expectDeepClose(projection.projected, expected.projection.projected);
    expectDeepClose(projection.projectedDeviation, expected.projection.projectedDeviation);
    expectDeepClose(projection.projectedExecution, expected.projection.projectedExecution);
    expectDeepClose(projection.remainingBudget, expected.projection.remainingBudget);
    expect(projection.remainingDays).toBe(expected.projection.remainingDays);
    expectDeepClose(projection.allowedDaily, expected.projection.allowedDaily);
    expectDeepClose(projection.paceAdjustment, expected.projection.paceAdjustment);
  });

  it("matches delinquency outputs", () => {
    const records = buildDelinquencyRecords(golden.delinquency, range);
    const monthly = buildDelinquencyMonthlySeries(records, range);
    const aggregates = aggregateDelinquencyCreditors(records);
    const totals = delinquencyTotals(records);

    expect(monthly.map((point) => point.deposited)).toEqual(expected.delinquency.monthlyDeposited);
    expect(monthly.map((point) => point.returned)).toEqual(expected.delinquency.monthlyReturned);
    expectDeepClose(
      monthly.map((point) => point.rate),
      expected.delinquency.monthlyRate,
    );
    expectDeepClose(aggregates, expected.delinquency.aggregate);
    expect(recurringDelinquencyCreditors(records)).toHaveLength(expected.delinquency.recurringCount);
    expect(totals.deposited).toBe(expected.delinquency.totalDeposited);
    expect(totals.returned).toBe(expected.delinquency.totalReturned);
    expectDeepClose(totals.rate, expected.delinquency.totalRate);
  });

  it("matches pricing totals", () => {
    const pricing = pricingForRange(golden.expenseGroups, range);

    expect(pricing.laborTotal).toBe(expected.pricing.laborTotal);
    expect(pricing.laborAverage).toBe(expected.pricing.laborAverage);
    expect(pricing.otherTotal).toBe(expected.pricing.otherTotal);
    expect(pricing.otherAverage).toBe(expected.pricing.otherAverage);
  });

  it("matches debt composition and health", () => {
    const rows = buildManagerialMonthlySeries({
      revenue: golden.revenue,
      expenseGroups: golden.expenseGroups,
      budgetGroups: golden.budgetGroups,
    });
    const january = rows[0];
    const health = evaluateDebtHealth({ rows, referenceMonthIndex: 1 });
    const debt = expected.debt;

    expect(january.totalExpenses).toBe(debt.totalExpenses);
    expect(january.investments).toBe(debt.investments);
    expect(january.loanPrincipal).toBe(debt.loanPrincipal);
    expect(january.loanInterest).toBe(debt.loanInterest);
    expect(january.debtService).toBe(debt.debtService);
    expect(january.generationBeforeInvestments).toBe(debt.generationBeforeInvestments);
    expect(january.generationBeforeDebt).toBe(debt.generationBeforeDebt);
    expectDeepClose(january.debtPressure, debt.debtPressure);
    expectDeepClose(january.debtCoverage, debt.debtCoverage);

    expectDeepClose(health.pressure, expected.health.pressure);
    expectDeepClose(health.coverage, expected.health.coverage);
    expect(health.healthy).toBe(expected.health.healthy);
    expect(health.warning).toBe(expected.health.warning);
    expect(health.newDebtEligible).toBe(expected.health.newDebtEligible);
    expect(health.weakMonths).toEqual(expected.health.weakMonths);
    expect(health.status).toEqual(expected.health.status);
  });

  it("matches health status thresholds", () => {
    const indicator = { min: 2.5, max: 3.2 };

    expect(indicatorTargetStatus(indicator, 3)).toEqual(expected.health.indicatorInRange);
    expect(indicatorTargetStatus(indicator, 2)).toEqual(expected.health.indicatorFarBelow);
    expect(indicatorTargetStatus(indicator, 2.4)).toEqual(expected.health.indicatorNearBelow);
    expect(delinquencyRisk(0.04)).toEqual(expected.health.riskAttention);
  });
});
