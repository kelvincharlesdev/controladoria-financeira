import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { MONTHS, type ExpenseGroup, type Indicator, type Revenue } from "@/types";

import { homeBudgetSeries, homeIndicatorRows, homeIndicatorStatus, homePeriodTotals } from "./home";
import { selectMonthRange } from "./month-selection";

function revenueWith(values: readonly number[]): Revenue {
  return {
    months: [...MONTHS],
    channels: [],
    totals: MONTHS.map((month, index) => ({
      month,
      revenue: values[index] ?? 0,
      target: null,
    })),
    hasTargets: false,
  };
}

function expenseGroup(dre: string, category: string, values: readonly number[]): ExpenseGroup {
  return { dre, category, actual: [...values] };
}

const seedRange = selectMonthRange(MONTHS, 0, 5);

describe("homePeriodTotals", () => {
  it("derives the seed KPIs over Janeiro through Junho", () => {
    const totals = homePeriodTotals({
      revenue: DEMO_DATA.revenue,
      expenseGroups: DEMO_DATA.expenseGroups,
      range: seedRange,
    });

    expect(totals.revenueTotal).toBe(75000);
    expect(totals.expenseTotal).toBe(39600);
    expect(totals.result).toBe(35400);
    expect(totals.margin).toBeCloseTo(0.472, 6);
    expect(totals.hasRevenue).toBe(true);
  });

  it("reports a negative result when expenses exceed revenue", () => {
    const totals = homePeriodTotals({
      revenue: revenueWith([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      expenseGroups: [expenseGroup("G", "C", [150, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])],
      range: seedRange,
    });

    expect(totals.revenueTotal).toBe(100);
    expect(totals.expenseTotal).toBe(150);
    expect(totals.result).toBe(-50);
    expect(totals.margin).toBeCloseTo(-0.5, 6);
  });

  it("nulls the margin without positive revenue", () => {
    const totals = homePeriodTotals({
      revenue: revenueWith(new Array(12).fill(0)),
      expenseGroups: [expenseGroup("G", "C", [50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])],
      range: seedRange,
    });

    expect(totals.revenueTotal).toBe(0);
    expect(totals.hasRevenue).toBe(false);
    expect(totals.margin).toBeNull();
  });

  it("counts only positive monthly revenue", () => {
    const totals = homePeriodTotals({
      revenue: revenueWith([-100, 200, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      expenseGroups: [],
      range: seedRange,
    });

    expect(totals.revenueTotal).toBe(200);
  });

  it("excludes financing cash movements from expenses", () => {
    const totals = homePeriodTotals({
      revenue: revenueWith(new Array(12).fill(0)),
      expenseGroups: [
        expenseGroup(
          "Financeiras",
          "Empréstimos Bancários Rotativo",
          [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        ),
        expenseGroup(
          "Financeiras",
          "Pagamento de Empréstimos",
          [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        ),
        expenseGroup(
          "Financeiras",
          "Estorno de Antecipação de Títulos",
          [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        ),
        expenseGroup("Administrativas", "Aluguel", [40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ],
      range: seedRange,
    });

    expect(totals.expenseTotal).toBe(40);
  });
});

describe("homeBudgetSeries", () => {
  it("sums budget and actual slots for the seed", () => {
    const series = homeBudgetSeries(DEMO_DATA.budgetGroups, seedRange);

    expect(series.budget).toEqual([6600, 6640, 6680, 6720, 6760, 6800]);
    expect(series.actual).toEqual([6500, 6540, 6580, 6620, 6660, 6700]);
  });

  it("treats missing slots as zero", () => {
    const series = homeBudgetSeries(
      [{ dre: "G", category: "C", actual: new Array(12).fill(0), budget: new Array(12).fill(0) }],
      seedRange,
    );

    expect(series.budget).toEqual([0, 0, 0, 0, 0, 0]);
    expect(series.actual).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe("homeIndicatorStatus", () => {
  it("marks values inside the target range as adequate", () => {
    expect(homeIndicatorStatus({ id: "x", min: 1, max: 3 }, 2)).toEqual({
      key: "good",
      label: "Adequado",
    });
  });

  it("marks values below 80% of the minimum as critical", () => {
    expect(homeIndicatorStatus({ id: "x", min: 10, max: 20 }, 7.9)).toEqual({
      key: "critical",
      label: "Crítico",
    });
  });

  it("marks values above 120% of the maximum as critical", () => {
    expect(homeIndicatorStatus({ id: "x", min: 10, max: 20 }, 25)).toEqual({
      key: "critical",
      label: "Crítico",
    });
  });

  it("marks values between the critical and target bands as attention", () => {
    expect(homeIndicatorStatus({ id: "x", min: 10, max: 20 }, 8.5)).toEqual({
      key: "warning",
      label: "Atenção",
    });
    expect(homeIndicatorStatus({ id: "x", min: 10, max: 20 }, 23)).toEqual({
      key: "warning",
      label: "Atenção",
    });
  });

  it("marks indicators without a target range as attention", () => {
    expect(homeIndicatorStatus({ id: "x", min: null, max: null }, 0.5)).toEqual({
      key: "warning",
      label: "Atenção",
    });
  });

  it("normalizes fractional solvency values and applies solvency thresholds", () => {
    expect(homeIndicatorStatus({ id: "solvency", min: 100, max: null }, 1.5)).toEqual({
      key: "good",
      label: "Adequado",
    });
    expect(homeIndicatorStatus({ id: "solvency", min: 100, max: null }, 0.79)).toEqual({
      key: "critical",
      label: "Crítico",
    });
    expect(homeIndicatorStatus({ id: "solvency", min: 100, max: null }, 0.9)).toEqual({
      key: "warning",
      label: "Atenção",
    });
  });
});

describe("homeIndicatorRows", () => {
  it("returns the seed indicator rows in order", () => {
    const rows = homeIndicatorRows(DEMO_DATA.indicators);

    expect(rows.map((row) => row.name)).toEqual([
      "Liquidez Corrente",
      "Liquidez Seca",
      "Liquidez Imediata",
      "Liquidez Geral",
      "Grau de Solvência",
    ]);
    expect(rows.map((row) => row.status.label)).toEqual([
      "Adequado",
      "Adequado",
      "Atenção",
      "Adequado",
      "Adequado",
    ]);
    expect(rows.at(-1)?.normalized).toBe(150);
  });

  it("filters indicators without a finite latest value", () => {
    const indicator: Indicator = {
      id: "empty",
      name: "Sem dado",
      min: null,
      max: null,
      formula: "",
      values: new Array(12).fill(null),
      history: [],
    };

    expect(homeIndicatorRows([indicator])).toEqual([]);
  });
});
