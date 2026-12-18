import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { formatCurrency, formatNumber, formatPercent } from "@/core/format";
import { MONTHS, type ExpenseGroup, type Indicator, type Revenue } from "@/types";

import { buildIndicatorsView } from "./indicators";

const DEFAULT_FILTERS = {
  indicatorId: null,
  range: 12 as const,
  historyMode: "monthly" as const,
  managerialMonth: null,
};

const emptyValues = () => Array.from({ length: 12 }, () => null);

function makeIndicator(overrides: Partial<Indicator> = {}): Indicator {
  return {
    id: "current",
    name: "Liquidez Corrente",
    min: 2.5,
    max: 3.2,
    formula: "Ativo Circulante / Passivo Circulante",
    values: emptyValues(),
    history: [],
    ...overrides,
  };
}

function dataWith(overrides: Partial<typeof DEMO_DATA> = {}) {
  return { ...DEMO_DATA, ...overrides };
}

describe("buildIndicatorsView", () => {
  it("builds the seed liquidity view with canonical options and defaults", () => {
    const view = buildIndicatorsView(DEMO_DATA, DEFAULT_FILTERS);

    expect(view.indicatorOptions.map((option) => option.name)).toEqual([
      "Liquidez Corrente",
      "Liquidez Seca",
      "Liquidez Imediata",
      "Liquidez Geral",
      "Grau de Solvência",
    ]);
    expect(view.selectedIndicatorId).toBe("current");
    expect(view.kpis).toHaveLength(5);
    expect(view.kpis[0]).toMatchObject({
      label: "Liquidez Corrente",
      value: formatNumber(2),
      tone: "green",
    });
    expect(view.kpis[0].note).toContain("Meta: 1,00 a 3,00");
    expect(view.kpis[0].note).toContain("Sem semana anterior");
    expect(view.kpis[0].note).toContain("Na meta");
    expect(view.kpis[2]).toMatchObject({
      label: "Liquidez Imediata",
      tone: "blue",
    });
    expect(view.kpis[2].note).toContain("Meta gerencial: não definida");
    expect(view.kpis[4]).toMatchObject({
      label: "Grau de Solvência",
      value: `${formatNumber(150)}%`,
      tone: "green",
    });
    expect(view.kpis[4].note).toContain("Meta gerencial: ≥ 100%");
    expect(view.kpis[4].note).toContain("Meta atingida");
  });

  it("builds the default trend and executive insights", () => {
    const view = buildIndicatorsView(DEMO_DATA, DEFAULT_FILTERS);

    expect(view.trend).toMatchObject({
      name: "Liquidez Corrente",
      isSolvency: false,
      min: 1,
      max: 3,
    });
    expect(view.trend?.values).toEqual([2]);
    expect(view.insights).toHaveLength(1);
    expect(view.insights[0]).toMatchObject({
      level: "warning",
      title: "Grau de Solvência em atenção",
    });
    expect(view.insights[0].text).toContain("Último valor 150,00.");
  });

  it("builds the fixed weekly and monthly history tables", () => {
    const view = buildIndicatorsView(DEMO_DATA, DEFAULT_FILTERS);

    expect(view.history.columns.map((column) => column.id)).toEqual([
      "current",
      "dry",
      "immediate",
      "general",
      "solvency",
    ]);
    expect(view.history.weekly.rows).toHaveLength(1);
    expect(view.history.weekly.rows[0].label).toBe("30/06/26");
    expect(view.history.weekly.rows[0].values).toEqual([
      formatNumber(2),
      formatNumber(1.5),
      formatNumber(0.5),
      formatNumber(1.8),
      `${formatNumber(150)}%`,
    ]);
    expect(view.history.monthly.rows).toHaveLength(1);
    expect(view.history.monthly.rows[0].label).toBe("jun./2026");
    expect(view.history.weekly.emptyLabel).toBe("Sem histórico semanal disponível.");
    expect(view.history.monthly.emptyLabel).toBe("Sem fechamentos mensais disponíveis.");
  });

  it("builds the seed managerial panel from revenue-bearing months", () => {
    const view = buildIndicatorsView(DEMO_DATA, DEFAULT_FILTERS);
    const managerial = view.managerial;

    expect(managerial.monthOptions.map((option) => option.month)).toEqual([
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
    ]);
    expect(managerial.selectedMonth).toBe(5);
    expect(managerial.kpis[0].value).toBe(formatPercent(250 / 15000));
    expect(managerial.kpis[1].value).toBe(formatPercent(350 / 15000));
    expect(managerial.kpis[0].tone).toBe("indigo");
    expect(managerial.kpis[1].tone).toBe("indigo");
    expect(managerial.kpis[0].note).toContain("Meta gerencial de pressão: 2% a 5% do faturamento");
    expect(managerial.kpis[0].note).toContain(
      "Análise: Abaixo da faixa de intensidade sobre o faturamento; avaliar ritmo e cronograma, separadamente da aderência ao orçamento.",
    );
    expect(managerial.kpis[0].note).toContain(
      "Comparativo: Maio: 1,7% · ↓ 0,0% pontos percentualis",
    );
    expect(managerial.kpis[1].note).toContain(
      "Composição: Rotativo + principal/amortização + juros de empréstimos",
    );
    expect(managerial.kpis[1].note).toContain(`${formatCurrency(350)} destinados aos empréstimos`);
    expect(managerial.kpis[1].note).toContain(formatCurrency(350));
    expect(managerial.chart?.labels).toEqual(["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"]);
    expect(managerial.chart?.investment[0]).toBeCloseTo((200 / 10000) * 100, 10);
    expect(managerial.chart?.debt[5]).toBeCloseTo((350 / 15000) * 100, 10);
    expect(managerial.insights).toHaveLength(4);
    expect(managerial.insights.map((insight) => insight.title)).toEqual([
      "Pressão dos investimentos recuou",
      "Pressão sobre empréstimos recuou",
      "Investimentos cobertos pela geração",
      "Leitura da dívida inclui o Rotativo",
    ]);
    expect(managerial.emptyLabel).toBeNull();
  });

  it("uses the singular comparison wording for a one-point move", () => {
    const revenue: Revenue = {
      months: [...MONTHS],
      channels: [],
      totals: MONTHS.map((month, index) => ({
        month,
        revenue: index === 0 || index === 1 ? 10000 : 0,
        target: null,
      })),
      hasTargets: false,
    };
    const expenseGroups: ExpenseGroup[] = [
      {
        dre: "Investimento",
        category: "Veículos",
        actual: MONTHS.map((_, index) => (index === 0 ? 100 : index === 1 ? 200 : 0)),
      },
    ];
    const view = buildIndicatorsView(
      dataWith({ revenue, expenseGroups, budgetGroups: [] }),
      DEFAULT_FILTERS,
    );

    expect(view.managerial.kpis[0].note).toContain(
      "Comparativo: Janeiro: 1,0% · ↑ 1,0% ponto percentual",
    );
    expect(view.managerial.kpis[0].note).not.toContain("pontos percentuais");
  });

  it("reports the largest monthly movement even without a target", () => {
    const history = (values: number[]) =>
      values.map((value, index) => ({
        date: `2026-0${index + 1}-10T12:00:00`,
        value,
      }));
    const indicators = [
      makeIndicator({
        id: "current",
        name: "Liquidez Corrente",
        min: 2.5,
        max: 3.2,
        history: history([2.6, 2.7]),
      }),
      makeIndicator({
        id: "immediate",
        name: "Liquidez Imediata",
        min: null,
        max: null,
        history: history([0.5, 0.1]),
      }),
    ];

    const view = buildIndicatorsView(dataWith({ indicators }), { ...DEFAULT_FILTERS, range: 52 });
    const monthly = view.insights.find((insight) => insight.title === "Maior movimento mensal");

    expect(monthly).toBeDefined();
    expect(monthly?.text).toContain("Liquidez Imediata: 0,50 em jan./2026 para 0,10 em fev./2026");
  });

  it("resolves the selected indicator by canonical key or raw id", () => {
    const byKey = buildIndicatorsView(DEMO_DATA, { ...DEFAULT_FILTERS, indicatorId: "dry" });
    const byRawId = buildIndicatorsView(DEMO_DATA, {
      ...DEFAULT_FILTERS,
      indicatorId: "current-liquidity",
    });
    const fallback = buildIndicatorsView(DEMO_DATA, {
      ...DEFAULT_FILTERS,
      indicatorId: "missing",
    });

    expect(byKey.selectedIndicatorId).toBe("dry");
    expect(byKey.trend?.name).toBe("Liquidez Seca");
    expect(byRawId.selectedIndicatorId).toBe("current");
    expect(fallback.selectedIndicatorId).toBe("current");
  });

  it("slices the trend to the requested window and normalizes solvency", () => {
    const history = Array.from({ length: 10 }, (_, index) => ({
      date: `2026-01-${String(index + 1).padStart(2, "0")}T12:00:00`,
      value: 1 + index,
    }));
    const indicator = makeIndicator({
      id: "solvency",
      name: "Grau de Solvência",
      min: 100,
      max: null,
      history,
    });

    const view = buildIndicatorsView(dataWith({ indicators: [indicator] }), {
      ...DEFAULT_FILTERS,
      range: 8,
    });

    expect(view.trend?.values).toHaveLength(8);
    expect(view.trend?.values[0]).toBe(300);
    expect(view.trend?.values.at(-1)).toBe(1000);
    expect(view.trend?.dates).toHaveLength(8);
    expect(view.trend?.max).toBeNull();
    expect(view.history.monthly.rows[0].values[4]).toBe(`${formatNumber(1000)}%`);
  });

  it("orders executive insights with the legacy cap", () => {
    const history = (values: number[]) =>
      values.map((value, index) => ({
        date: `2026-0${index + 1}-10T12:00:00`,
        value,
      }));
    const indicators: Indicator[] = [
      makeIndicator({ id: "current", name: "Liquidez Corrente", history: history([2.4, 2.8]) }),
      makeIndicator({
        id: "dry",
        name: "Liquidez Seca",
        min: 1.5,
        max: 1.8,
        history: history([1, 1.2]),
      }),
      makeIndicator({
        id: "general",
        name: "Liquidez Geral",
        min: 1.6,
        max: 1.9,
        history: history([2, 1.9]),
      }),
      makeIndicator({
        id: "solvency",
        name: "Grau de Solvência",
        min: 100,
        max: null,
        history: history([150, 90]),
      }),
    ];

    const view = buildIndicatorsView(dataWith({ indicators }), { ...DEFAULT_FILTERS, range: 52 });

    expect(view.insights.length).toBeLessThanOrEqual(4);
    expect(view.insights[0].level).toBe("critical");
    expect(view.insights[0].title).toContain("Liquidez Seca");
    expect(view.insights.some((insight) => insight.title === "Maior movimento mensal")).toBe(true);
  });

  it("fills a missing canonical column with the legacy dash", () => {
    const indicator = makeIndicator({
      id: "current",
      name: "Liquidez Corrente",
      history: [{ date: "2026-03-10T12:00:00", value: 2.7 }],
    });
    const view = buildIndicatorsView(dataWith({ indicators: [indicator] }), DEFAULT_FILTERS);

    expect(view.history.weekly.rows[0].values).toEqual([formatNumber(2.7), "—", "—", "—", "—"]);
  });

  it("uses the latest closed month by default and honors a valid or invalid selection", () => {
    const valid = buildIndicatorsView(DEMO_DATA, {
      ...DEFAULT_FILTERS,
      managerialMonth: 0,
    });
    const invalid = buildIndicatorsView(DEMO_DATA, {
      ...DEFAULT_FILTERS,
      managerialMonth: 99,
    });

    expect(valid.managerial.selectedMonth).toBe(0);
    expect(valid.managerial.kpis[0].value).toBe(formatPercent(200 / 10000));
    expect(invalid.managerial.selectedMonth).toBe(5);
  });

  it("renders the managerial empty state when no month has revenue", () => {
    const revenue: Revenue = {
      months: [...MONTHS],
      channels: [],
      totals: MONTHS.map((month) => ({ month, revenue: 0, target: null })),
      hasTargets: false,
    };
    const view = buildIndicatorsView(dataWith({ revenue }), DEFAULT_FILTERS);

    expect(view.managerial.monthOptions).toEqual([]);
    expect(view.managerial.kpis).toEqual([]);
    expect(view.managerial.chart).toBeNull();
    expect(view.managerial.insights).toEqual([]);
    expect(view.managerial.emptyLabel).toBe("Sem base para análise.");
  });
});
