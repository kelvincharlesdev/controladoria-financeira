import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { MONTHS, type AppData } from "@/types";

import { buildBudgetView } from "./budget";

const months = (values: number[]) => Array.from({ length: 12 }, (_, i) => values[i] ?? 0);

const activeMonths = MONTHS.slice(0, 6);
const all = { start: 0, end: 5, dre: "all" };

describe("buildBudgetView", () => {
  it("derives the seed options, defaults, KPIs, and table", () => {
    const view = buildBudgetView(DEMO_DATA, activeMonths, all);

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
    expect(view.dre).toBe("all");
    expect(view.singleMonth).toBe(false);
    expect(view.series).toMatchObject({
      totalActual: 39600,
      totalBudget: 40200,
      deviation: -600,
    });
    expect(view.series.execution).toBeCloseTo(39600 / 40200, 6);
    expect(view.kpis).toEqual([
      {
        label: "Orçamento acumulado",
        value: "R$\u00a040.200",
        note: "6 meses analisados",
        tone: "navy",
      },
      {
        label: "Realizado acumulado",
        value: "R$\u00a039.600",
        note: "98,5% de execução",
        tone: "blue",
      },
      {
        label: "Desvio acumulado",
        value: "-R$\u00a0600",
        note: "Abaixo do orçamento",
        tone: "green",
      },
      {
        label: "Folga do último mês",
        value: "1,5%",
        note: "Abaixo do orçamento gerencial comparável",
        tone: "green",
      },
    ]);
    expect(view.groups.map((row) => row.category)).toEqual([
      "Despesas com Pessoal",
      "Despesas Financeiras / Bancos",
      "Investimento",
      "Despesas Administrativas",
    ]);
    expect(view.groups[0]).toMatchObject({
      budget: 28950,
      actual: 30150,
      deviation: 1200,
      unbudgeted: false,
      categories: [{ category: "Salários", total: 30150 }],
    });
  });

  it("derives the seed projection, trend, insights, and priorities", () => {
    const view = buildBudgetView(DEMO_DATA, activeMonths, all);

    expect(view.projection.visible).toBe(false);
    expect(view.trend.months).toEqual(["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho"]);
    expect(view.trend.actual).toHaveLength(6);
    expect(view.trend.budget).toHaveLength(6);
    expect(view.insights.map((item) => item.kind)).toEqual([
      "accumulated",
      "worst-pressure",
      "latest-over",
      "financial",
    ]);
    expect(view.insights.map((item) => item.level)).toEqual(["good", "warning", "warning", "good"]);
    expect(view.insights[1]).toMatchObject({
      group: "Despesas com Pessoal",
      deviation: 1200,
      monthsOver: 6,
      monthCount: 6,
      drivers: ["Salários"],
    });
    expect(view.priorities).toHaveLength(1);
    expect(view.priorities[0]).toMatchObject({
      category: "Despesas com Pessoal",
      deviation: 1200,
      monthsOver: 6,
      monthCount: 6,
      recurring: true,
      level: "warning",
      suffix: null,
      latestDeviation: 200,
    });
  });

  it("defaults a missing range and DRE selection", () => {
    const view = buildBudgetView(DEMO_DATA, activeMonths, {
      start: null,
      end: null,
      dre: "Grupo inexistente",
    });

    expect(view.start).toBe(0);
    expect(view.end).toBe(5);
    expect(view.dre).toBe("all");
  });

  it("normalizes a reversed range ascending", () => {
    const view = buildBudgetView(DEMO_DATA, activeMonths, {
      start: 3,
      end: 1,
      dre: "all",
    });

    expect(view.start).toBe(1);
    expect(view.end).toBe(3);
    expect(view.months).toEqual(["Fevereiro", "Março", "Abril"]);
  });
});

describe("buildBudgetView with a synthetic dataset", () => {
  const data: AppData = {
    ...DEMO_DATA,
    dataQuality: { ...DEMO_DATA.dataQuality, baseCutoffDate: "2026-02-10" },
    expenseGroups: [
      {
        dre: "Despesas Financeiras / Bancos",
        category: "Juros sobre Empréstimos",
        actual: months([100, 200, 0]),
      },
      {
        dre: "Despesas Financeiras / Bancos",
        category: "Empréstimos Bancários Rotativo",
        actual: months([999, 999, 999]),
      },
      {
        dre: "Despesas com Pessoal",
        category: "Salários",
        actual: months([0, 500, 0]),
      },
    ],
    budgetGroups: [
      {
        dre: "Despesas Financeiras / Bancos",
        category: "Despesas Financeiras / Bancos",
        actual: months([]),
        budget: months([300, 400, 300]),
      },
      {
        dre: "Despesas com Pessoal",
        category: "Despesas com Pessoal",
        actual: months([]),
        budget: months([0, 1000, 0]),
      },
    ],
  };
  const firstMonths = MONTHS.slice(0, 3);

  it("excludes financing cash movements from the realized amount", () => {
    const view = buildBudgetView(data, firstMonths, {
      start: 0,
      end: 0,
      dre: "Despesas Financeiras / Bancos",
    });

    expect(view.series.totalActual).toBe(100);
    expect(view.series.totalBudget).toBe(300);
    expect(view.groups).toHaveLength(1);
    expect(view.groups[0].categories).toEqual([
      { category: "Juros sobre Empréstimos", total: 100 },
    ]);
  });

  it("uses single-month KPI labels and the open-month projection", () => {
    const view = buildBudgetView(data, firstMonths, {
      start: 1,
      end: 1,
      dre: "all",
    });

    expect(view.singleMonth).toBe(true);
    expect(view.series.totalActual).toBe(700);
    expect(view.series.totalBudget).toBe(1400);
    expect(view.kpis[0]).toMatchObject({
      label: "Orçamento do mês",
      value: "R$\u00a01.400",
      note: "1 mês analisado",
    });
    expect(view.kpis[3]).toMatchObject({ label: "Folga do último mês", value: "50,0%" });
    expect(view.projection.visible).toBe(true);
    expect(view.projection.month).toBe("Fevereiro");
    expect(view.projection.elapsedDays).toBe(10);
    expect(view.projection.insight?.kind).toBe("over-critical");
    expect(view.projection.insight?.level).toBe("critical");
    expect(view.priorities).toEqual([]);
  });

  it("hides the projection for a month other than the cutoff month", () => {
    const view = buildBudgetView(data, firstMonths, {
      start: 0,
      end: 0,
      dre: "all",
    });

    expect(view.projection.visible).toBe(false);
  });

  it("marks the latest-month KPI as not comparable without a budget", () => {
    const unbudgeted: AppData = {
      ...data,
      expenseGroups: [
        {
          dre: "Despesas Administrativas",
          category: "Categoria X",
          actual: months([100]),
        },
      ],
      budgetGroups: [
        {
          dre: "Despesas Administrativas",
          category: "Despesas Administrativas",
          actual: months([]),
          budget: months([]),
        },
      ],
    };
    const view = buildBudgetView(unbudgeted, MONTHS.slice(0, 1), {
      start: 0,
      end: 0,
      dre: "all",
    });

    expect(view.series.latestBudget).toBe(0);
    expect(view.kpis[3]).toEqual({
      label: "Último mês sem orçamento comparável",
      value: "—",
      note: "Sem orçamento comparável no último mês",
      tone: "yellow",
    });
  });

  it("classifies every table situation", () => {
    const scenarios: AppData = {
      ...data,
      expenseGroups: [
        {
          dre: "Despesas Administrativas",
          category: "Categoria A",
          actual: months([150]),
        },
        { dre: "Despesas com Pessoal", category: "Salários", actual: months([104]) },
        { dre: "Investimento", category: "Categoria B", actual: months([90]) },
        {
          dre: "Despesas Financeiras / Bancos",
          category: "Tarifas Bancárias",
          actual: months([50]),
        },
      ],
      budgetGroups: [
        {
          dre: "Despesas Administrativas",
          category: "Despesas Administrativas",
          actual: months([]),
          budget: months([100]),
        },
        {
          dre: "Despesas com Pessoal",
          category: "Despesas com Pessoal",
          actual: months([]),
          budget: months([100]),
        },
        {
          dre: "Investimento",
          category: "Investimento",
          actual: months([]),
          budget: months([100]),
        },
        {
          dre: "Despesas Financeiras / Bancos",
          category: "Despesas Financeiras / Bancos",
          actual: months([]),
          budget: months([]),
        },
      ],
    };
    const view = buildBudgetView(scenarios, MONTHS.slice(0, 1), {
      start: 0,
      end: 0,
      dre: "all",
    });
    const byCategory = new Map(view.groups.map((row) => [row.category, row]));

    expect(byCategory.get("Despesas Administrativas")?.situation).toEqual({
      key: "critical",
      label: "Crítico",
    });
    expect(byCategory.get("Despesas com Pessoal")?.situation).toEqual({
      key: "warning",
      label: "Atenção",
    });
    expect(byCategory.get("Investimento")?.situation).toEqual({
      key: "good",
      label: "Controlado",
    });
    expect(byCategory.get("Despesas Financeiras / Bancos")?.situation).toEqual({
      key: "critical",
      label: "Sem orçamento",
    });
    expect(byCategory.get("Despesas Financeiras / Bancos")?.executionDisplay).toBe("—");
  });
});
