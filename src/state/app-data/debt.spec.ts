import { describe, expect, it } from "vitest";

import { formatCurrency, formatNumber, formatPercent } from "@/core/format";
import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { MONTHS, type AppData, type DebtProjection, type ExpenseGroup } from "@/types";

import { buildDebtView, referenceMonthIndex } from "./debt";

function monthly(entries: Record<number, number> = {}): number[] {
  return Array.from({ length: 12 }, (_, index) => entries[index] ?? 0);
}

const SIX_MONTHS = (value: number) =>
  monthly({ 0: value, 1: value, 2: value, 3: value, 4: value, 5: value });

function makeExpenseGroups(options: {
  principal?: number[];
  interest?: number[];
  revolving?: number[];
  aluguel?: number[];
  investimento?: number[];
}): ExpenseGroup[] {
  return [
    {
      dre: "Despesas Administrativas",
      category: "Aluguel",
      actual: options.aluguel ?? SIX_MONTHS(2000),
    },
    {
      dre: "Despesas Financeiras / Bancos",
      category: "Juros sobre Empréstimos",
      actual: options.interest ?? SIX_MONTHS(1000),
    },
    {
      dre: "Despesas Financeiras / Bancos",
      category: "Pagamento de Empréstimos",
      actual: options.principal ?? SIX_MONTHS(4000),
    },
    {
      dre: "Despesas Financeiras / Bancos",
      category: "Empréstimos Bancários Rotativo",
      actual: options.revolving ?? monthly(),
    },
    {
      dre: "Investimento",
      category: "Veículos",
      actual: options.investimento ?? SIX_MONTHS(1000),
    },
  ];
}

function makeData(
  options: {
    cutoff?: string;
    revenue?: number[];
    expenseGroups?: ExpenseGroup[];
    debtProjection?: DebtProjection;
  } = {},
): AppData {
  const revenue = options.revenue ?? SIX_MONTHS(100000);

  return {
    ...DEMO_DATA,
    revenue: {
      months: [...MONTHS],
      channels: [],
      totals: MONTHS.map((month, index) => ({
        month,
        revenue: revenue[index],
        target: null,
      })),
      hasTargets: false,
    },
    expenseGroups: options.expenseGroups ?? makeExpenseGroups({}),
    budgetGroups: [
      {
        dre: "Investimento",
        category: "Investimento",
        actual: monthly(),
        budget: SIX_MONTHS(1000),
      },
    ],
    dataQuality: {
      ...DEMO_DATA.dataQuality,
      baseCutoffDate: options.cutoff ?? "2026-06-15",
    },
    debtProjection: options.debtProjection,
  };
}

const PROJECTION: DebtProjection = {
  institutions: ["Santander", "Itaú", "Bradesco", "BB", "Caixa", "Sem parcela"],
  months: [
    {
      month: "2026-11",
      values: [100, 200, 300, 400, 500, 0],
      total: 1500,
    },
    {
      month: "2026-12",
      values: [90, 180, 270, 360, 450, 0],
      total: 1350,
    },
    {
      month: "2027-01",
      values: [80, 160, 240, 320, 400, 0],
      total: 1200,
    },
  ],
};

describe("referenceMonthIndex", () => {
  it("treats the cutoff month as partial", () => {
    expect(referenceMonthIndex("2026-06-15")).toBe(5);
    expect(referenceMonthIndex("2026-01-01")).toBe(0);
  });

  it("falls back to a fully closed year without a valid cutoff", () => {
    expect(referenceMonthIndex(null)).toBe(12);
    expect(referenceMonthIndex(undefined)).toBe(12);
    expect(referenceMonthIndex("")).toBe(12);
    expect(referenceMonthIndex("2026-13-01")).toBe(12);
  });
});

describe("buildDebtView analysis", () => {
  it("consolidates only closed months and labels the cutoff month as partial", () => {
    const view = buildDebtView(makeData());
    const analysis = view.analysis;

    expect(analysis.periodPill).toBe("Janeiro a Junho · conforme base importada");
    expect(analysis.healthSubtitle).toBe("Análise consolidada dos meses fechados até Junho");
    expect(analysis.monthlyRows).toHaveLength(6);
    expect(analysis.monthlyRows[5].month).toBe("Junho (parcial)");
    expect(analysis.monthlyRows[0].month).toBe("Janeiro");
  });

  it("builds the four consolidated KPI cards", () => {
    const { kpis } = buildDebtView(makeData()).analysis;

    expect(kpis[0]).toMatchObject({
      label: "Faturamento médio mensal",
      value: formatCurrency(100000),
      note: "5 mês(es) fechado(s) com faturamento",
      tone: "blue",
    });
    expect(kpis[1]).toMatchObject({
      label: "Serviço médio mensal da dívida",
      value: formatCurrency(5000),
      note: "5 mês(es) fechado(s) com pagamento",
      tone: "yellow",
    });
    expect(kpis[2]).toMatchObject({
      label: "Pressão consolidada do período",
      value: formatPercent(0.05),
      tone: "green",
    });
    expect(kpis[3]).toMatchObject({
      label: "Cobertura consolidada",
      value: `${formatNumber(19.6)}x`,
      tone: "green",
    });
  });

  it("marks healthy debt and new-debt eligibility", () => {
    const { health, newDebt } = buildDebtView(makeData()).analysis;

    expect(health.tone).toBe("green");
    expect(health.healthy).toBe(true);
    expect(health.headline).toBe("SIM — pagamento em faixa saudável");
    expect(health.copy).toContain("dentro da meta de até 5%");
    expect(health.copy).toContain(
      "Não houve mês com cobertura abaixo de 1,00x entre os meses avaliáveis.",
    );
    expect(health.averages).toEqual({
      debtService: formatCurrency(5000),
      revenue: formatCurrency(100000),
    });
    expect(newDebt.allowed).toBe(true);
    expect(newDebt.headline).toBe("SIM, para avaliar uma nova operação");
  });

  it("keeps a closing month closed when the cutoff is later", () => {
    const cutoffAfter = buildDebtView(makeData({ cutoff: "2026-08-15" })).analysis;
    const cutoffMissing = buildDebtView(makeData({ cutoff: "" })).analysis;

    expect(cutoffAfter.monthlyRows.some((row) => row.month.includes("(parcial)"))).toBe(false);
    expect(cutoffAfter.monthlyRows[5].month).toBe("Junho");
    expect(cutoffMissing.monthlyRows.some((row) => row.month.includes("(parcial)"))).toBe(false);
  });

  it("reports an unhealthy, critical verdict with red pressure", () => {
    const data = makeData({
      expenseGroups: makeExpenseGroups({
        principal: SIX_MONTHS(25000),
        interest: SIX_MONTHS(5000),
      }),
    });
    const { health, kpis } = buildDebtView(data).analysis;

    expect(health.tone).toBe("red");
    expect(health.healthy).toBe(false);
    expect(health.headline).toBe("NÃO — pagamento fora da meta saudável");
    expect(health.copy).toContain("Pelo menos um dos critérios não foi atingido.");
    expect(kpis[2].tone).toBe("red");
  });

  it("lists weak months and uses the warning tone", () => {
    const data = makeData({
      revenue: monthly({ 0: 100000, 1: 1000 }),
      expenseGroups: makeExpenseGroups({
        aluguel: monthly(),
        investimento: monthly(),
        principal: SIX_MONTHS(4000).map((value, index) => (index < 2 ? 4000 : 0)),
        interest: SIX_MONTHS(1000).map((value, index) => (index < 2 ? 1000 : 0)),
      }),
      cutoff: "2026-03-15",
    });
    const { health } = buildDebtView(data).analysis;

    expect(health.tone).toBe("yellow");
    expect(health.headline).toBe("NÃO — pagamento fora da meta saudável");
    expect(health.copy).toContain("a cobertura ficou abaixo de 1,00x em Fevereiro.");
  });

  it("classifies monthly pressure and coverage tones", () => {
    const { monthlyRows } = buildDebtView(makeData()).analysis;

    expect(monthlyRows[0]).toMatchObject({
      pressure: formatPercent(0.05),
      pressureTone: "green",
      coverage: `${formatNumber(19.6)}x`,
      coverageTone: "green",
      revenue: formatCurrency(100000),
      debtService: formatCurrency(5000),
    });
  });

  it("renders the legacy method note", () => {
    const { methodNote } = buildDebtView(makeData()).analysis;

    expect(methodNote).toContain("A pressão consolidada é calculada pelo serviço total da dívida");
    expect(methodNote).toContain("pressão ≤ 5% e cobertura ≥ 1,20x");
  });

  it("keeps the seed analysis stable with an early cutoff", () => {
    const { analysis } = buildDebtView(DEMO_DATA);

    expect(analysis.periodPill).toBe("Janeiro a Junho · conforme base importada");
    expect(analysis.kpis[0].value).toBe(formatCurrency(0));
    expect(analysis.kpis[2].value).toBe("Sem base");
    expect(analysis.kpis[3].value).toBe("—");
    expect(analysis.health.copy).toContain("Sem base");
  });
});

describe("buildDebtView projection", () => {
  it("builds the five projection KPI cards", () => {
    const projection = buildDebtView(makeData({ debtProjection: PROJECTION })).projection;

    expect(projection).not.toBeNull();
    expect(projection?.kpis).toEqual([
      {
        label: "Total de parcelas futuras",
        value: formatCurrency(4050),
        detail: "Soma dos compromissos projetados",
      },
      { label: "Compromisso inicial", value: formatCurrency(1500), detail: "nov. de 26" },
      { label: "Pico mensal", value: formatCurrency(1500), detail: "nov. de 26" },
      {
        label: "Último compromisso mensal",
        value: formatCurrency(1200),
        detail: "jan. de 27",
      },
      {
        label: "Redução mensal no período",
        value: formatCurrency(300),
        detail: "Comparação entre início e fim",
      },
    ]);
  });

  it("builds the monthly line and sorted institution charts", () => {
    const projection = buildDebtView(makeData({ debtProjection: PROJECTION })).projection;

    expect(projection?.lineChart).toEqual({
      labels: ["nov. de 26", "dez. de 26", "jan. de 27"],
      totals: [1500, 1350, 1200],
    });
    expect(projection?.institutionChart.labels).toEqual([
      "Caixa",
      "BB",
      "Bradesco",
      "Itaú",
      "Santander",
      "Sem parcela",
    ]);
    expect(projection?.institutionChart.totals).toEqual([1350, 1080, 810, 540, 270, 0]);
  });

  it("builds the annual and institution exposure rows", () => {
    const projection = buildDebtView(makeData({ debtProjection: PROJECTION })).projection;

    expect(projection?.yearRows).toEqual([
      {
        year: "2026",
        total: formatCurrency(2850),
        average: formatCurrency(1425),
        peak: formatCurrency(1500),
      },
      {
        year: "2027",
        total: formatCurrency(1200),
        average: formatCurrency(1200),
        peak: formatCurrency(1200),
      },
    ]);
    expect(projection?.institutionRows[5]).toEqual({
      name: "Sem parcela",
      total: formatCurrency(0),
      lastMonth: "-",
    });
    expect(projection?.institutionRows[0].lastMonth).toBe("jan. de 27");
    expect(projection?.institutionRows[0].total).toBe(formatCurrency(270));
  });

  it("builds the detailed monthly flow", () => {
    const projection = buildDebtView(makeData({ debtProjection: PROJECTION })).projection;

    expect(projection?.detail.institutions).toHaveLength(6);
    expect(projection?.detail.rows[0]).toEqual({
      month: "nov. de 26",
      values: [
        formatCurrency(100),
        formatCurrency(200),
        formatCurrency(300),
        formatCurrency(400),
        formatCurrency(500),
        formatCurrency(0),
      ],
      total: formatCurrency(1500),
    });
  });

  it("returns null when the projection is absent or empty", () => {
    expect(buildDebtView(makeData()).projection).toBeNull();
    expect(
      buildDebtView(makeData({ debtProjection: { institutions: [], months: [] } })).projection,
    ).toBeNull();
  });

  it("uses the seed projection", () => {
    const projection = buildDebtView(DEMO_DATA).projection;

    expect(projection?.kpis).toHaveLength(5);
    expect(projection?.detail.institutions).toEqual(["Instituição Sintética"]);
  });
});
