import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { MONTHS } from "@/types";

import { buildRevenueExpensesView } from "./revenue-expenses";

const activeMonths = MONTHS.slice(0, 6);
const all = { start: 0, end: 5, dre: "all" };

describe("buildRevenueExpensesView", () => {
  it("derives the seed options, executive KPIs, and notes", () => {
    const view = buildRevenueExpensesView(DEMO_DATA, activeMonths, all);

    expect(view.start).toBe(0);
    expect(view.end).toBe(5);
    expect(view.months).toEqual(["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho"]);
    expect(view.monthOptions).toHaveLength(6);
    expect(view.dreOptions).toEqual([
      "Despesas Administrativas",
      "Despesas Financeiras / Bancos",
      "Despesas com Pessoal",
      "Investimento",
    ]);
    expect(view.executive).toMatchObject({
      comparableRevenue: 75000,
      expense: 39600,
      result: 35400,
      monthCount: 6,
      pendingMonths: [],
      partialMonth: "Janeiro",
      cutoffLabel: "01/01",
    });
    expect(view.executive.efficiency).toBeCloseTo(0.472, 6);
    expect(view.executive.partialSuffix).toBe(" · Janeiro parcial até 01/01");
    expect(view.executive.revenueNote).toBe("6 meses selecionados · Janeiro parcial até 01/01");
    expect(view.executive.expenseNote).toBe("6 meses selecionados · Janeiro parcial até 01/01");
    expect(view.comparisonLabels[0]).toBe("Janeiro · parcial até 01/01");
    expect(view.comparisonLabels[1]).toBe("Fevereiro");
  });

  it("derives the seed pill, highlights, insights, and channels", () => {
    const view = buildRevenueExpensesView(DEMO_DATA, activeMonths, all);

    expect(view.pill).toMatchObject({
      level: "good",
      kind: "positive",
      label: "Eficiência acumulada positiva",
    });
    expect(view.highlights.latestResult).toBe(8300);
    expect(view.highlights.topCategory).toEqual({ category: "Salários", total: 30150 });
    expect(view.compareInsights.map((item) => item.kind)).toEqual([
      "accumulated",
      "latest",
      "lowest",
      "target",
    ]);
    expect(view.channels).toHaveLength(1);
    expect(view.channels[0]).toMatchObject({
      channel: "Canal Sintético",
      revenue: 75000,
      target: 61500,
      difference: 13500,
      share: 1,
    });
    expect(view.channels[0].attainment).toBeCloseTo(75000 / 61500, 6);
    expect(view.channelTotals).toEqual({ revenue: 75000, hasTargets: true });
  });

  it("derives the seed expense series and diagnostics", () => {
    const view = buildRevenueExpensesView(DEMO_DATA, activeMonths, all);

    expect(view.expenseSeries.months).toHaveLength(6);
    expect(view.expenseSeries.actual).toEqual([6500, 6540, 6580, 6620, 6660, 6700]);
    expect(view.expenseSeries.moving).toEqual([6500, 6520, 6540, 6580, 6620, 6660]);
    expect(view.expenseInsights.map((item) => item.kind)).toEqual([
      "latest-change",
      "trend",
      "concentration",
      "volatility",
    ]);
    expect(view.expenseInsights[0].level).toBe("warning");
    expect(view.expenseInsights[1].level).toBe("good");
    expect(view.expenseInsights[2].level).toBe("warning");
    expect(view.expenseInsights[2].categories).toEqual([
      "Salários",
      "Aluguel",
      "Juros sobre Empréstimos",
    ]);
    expect(view.expenseInsights[3]).toMatchObject({
      level: "warning",
      volatilityCategory: "Veículos",
    });
    expect(view.equilibrium.currentMonth).toBe("Janeiro");
    expect(view.equilibrium.forecast).toBe(310000);
  });

  it("scopes expenses by DRE without touching revenue", () => {
    const view = buildRevenueExpensesView(DEMO_DATA, activeMonths, {
      ...all,
      dre: "Despesas com Pessoal",
    });

    expect(view.executive.expense).toBe(30150);
    expect(view.executive.result).toBe(44850);
    expect(view.executive.comparableRevenue).toBe(75000);
    expect(view.channels[0].revenue).toBe(75000);
    expect(view.comparison.rows[0].expense).toBe(5000);
    expect(view.equilibrium).toEqual(
      buildRevenueExpensesView(DEMO_DATA, activeMonths, all).equilibrium,
    );
  });

  it("falls back to all groups for an unknown DRE", () => {
    const view = buildRevenueExpensesView(DEMO_DATA, activeMonths, {
      ...all,
      dre: "Desconhecido",
    });

    expect(view.dre).toBe("all");
    expect(view.executive.expense).toBe(39600);
  });

  it("normalizes a reversed range", () => {
    const view = buildRevenueExpensesView(DEMO_DATA, activeMonths, {
      start: 5,
      end: 2,
      dre: "all",
    });

    expect(view.start).toBe(2);
    expect(view.end).toBe(5);
    expect(view.months).toEqual(["Março", "Abril", "Maio", "Junho"]);
    expect(view.executive.comparableRevenue).toBe(54000);
    expect(view.executive.expense).toBe(26560);
    expect(view.executive.result).toBe(27440);
  });

  it("keeps months awaiting revenue as pending", () => {
    const data = {
      ...DEMO_DATA,
      revenue: {
        ...DEMO_DATA.revenue,
        totals: DEMO_DATA.revenue.totals.map((item, index) =>
          index === 0 ? item : { ...item, revenue: 0 },
        ),
      },
    };
    const view = buildRevenueExpensesView(data, activeMonths, all);

    expect(view.executive.comparableRevenue).toBe(10000);
    expect(view.executive.expense).toBe(39600);
    expect(view.executive.pendingMonths).toEqual(["Fevereiro", "Março", "Abril", "Maio", "Junho"]);
    expect(view.executive.revenueNote).toContain("aguardando faturamento");
    expect(view.pill.kind).toBe("awaiting");
  });

  it("labels the partial month from the cutoff date", () => {
    const data = {
      ...DEMO_DATA,
      dataQuality: { ...DEMO_DATA.dataQuality, baseCutoffDate: "2026-03-17" },
    };
    const view = buildRevenueExpensesView(data, activeMonths, { start: 0, end: 2, dre: "all" });

    expect(view.executive.partialMonth).toBe("Março");
    expect(view.executive.cutoffLabel).toBe("17/03");
    expect(view.executive.revenueNote).toBe("3 meses selecionados · Março parcial até 17/03");
    expect(view.comparisonLabels[2]).toBe("Março · parcial até 17/03");
    expect(view.expenseInsights[0].partial).toBe(true);
  });

  it("handles an empty active-month list", () => {
    const view = buildRevenueExpensesView(DEMO_DATA, [], { start: null, end: null, dre: "all" });

    expect(view.months).toEqual([]);
    expect(view.monthOptions).toEqual([]);
    expect(view.comparison.rows).toEqual([]);
    expect(view.pill.kind).toBe("unavailable");
    expect(view.executive.efficiency).toBeNull();
    expect(view.channels).toEqual([]);
    expect(view.expenseInsights).toEqual([]);
  });
});
