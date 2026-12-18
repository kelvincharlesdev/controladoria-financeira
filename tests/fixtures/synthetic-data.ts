import { MONTHS, type AppData, type Indicator, type MonthName } from "@/types";

const MOVEMENT_THROUGH = 5;

function monthly(value: number): number[] {
  return MONTHS.map((_, index) => (index <= MOVEMENT_THROUGH ? value + index * 10 : 0));
}

function annualTotal(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function revenueMonth(index: number, value: number, target: number) {
  return { month: MONTHS[index] as MonthName, revenue: value, target };
}

const revenueValues = [10000, 11000, 12000, 13000, 14000, 15000, 0, 0, 0, 0, 0, 0];
const revenueTargets = [9000, 9500, 10000, 10500, 11000, 11500, 0, 0, 0, 0, 0, 0];

function indicator(
  id: string,
  name: string,
  min: number | null,
  max: number | null,
  formula: string,
  value: number,
): Indicator {
  const values = MONTHS.map((_, index) => (index <= MOVEMENT_THROUGH ? value : null));

  return {
    id,
    name,
    min,
    max,
    formula,
    values,
    history: [{ date: "2026-06-30", value }],
  };
}

export const DEMO_DATA: AppData = {
  revenue: {
    months: [...MONTHS],
    channels: [
      {
        channel: "Canal Sintético",
        months: MONTHS.map((_, index) =>
          revenueMonth(index, revenueValues[index], revenueTargets[index]),
        ),
      },
    ],
    totals: MONTHS.map((_, index) =>
      revenueMonth(index, revenueValues[index], revenueTargets[index]),
    ),
    hasTargets: true,
  },
  delinquency: [
    {
      month: "Janeiro",
      creditors: [{ name: "Credor Sintético A", deposited: 1000, returned: 10 }],
    },
    {
      month: "Fevereiro",
      creditors: [{ name: "Credor Sintético B", deposited: 800, returned: 20 }],
    },
  ],
  expenseGroups: [
    {
      dre: "Despesas Administrativas",
      category: "Aluguel",
      actual: monthly(1000),
    },
    {
      dre: "Despesas com Pessoal",
      category: "Salários",
      actual: monthly(5000),
    },
    {
      dre: "Despesas Financeiras / Bancos",
      category: "Juros sobre Empréstimos",
      actual: monthly(300),
    },
    {
      dre: "Investimento",
      category: "Veículos",
      actual: monthly(200),
    },
  ],
  budgetGroups: [
    {
      dre: "Despesas Administrativas",
      category: "Despesas Administrativas",
      actual: monthly(1000),
      budget: monthly(1200),
      annualBudget: annualTotal(monthly(1200)),
    },
    {
      dre: "Despesas com Pessoal",
      category: "Despesas com Pessoal",
      actual: monthly(5000),
      budget: monthly(4800),
      annualBudget: annualTotal(monthly(4800)),
    },
    {
      dre: "Despesas Financeiras / Bancos",
      category: "Despesas Financeiras / Bancos",
      actual: monthly(300),
      budget: monthly(350),
      annualBudget: annualTotal(monthly(350)),
    },
    {
      dre: "Investimento",
      category: "Investimento",
      actual: monthly(200),
      budget: monthly(250),
      annualBudget: annualTotal(monthly(250)),
    },
  ],
  indicators: [
    indicator(
      "current-liquidity",
      "Liquidez Corrente",
      1,
      3,
      "ativo circulante / passivo circulante",
      2,
    ),
    indicator("quick-liquidity", "Liquidez Seca", 1, 3, "ativo líquido / passivo circulante", 1.5),
    indicator(
      "immediate-liquidity",
      "Liquidez Imediata",
      null,
      null,
      "disponibilidades / passivo circulante",
      0.5,
    ),
    indicator("general-liquidity", "Liquidez Geral", 1, 3, "ativo total / passivo total", 1.8),
    indicator("solvency", "Grau de Solvência", 100, null, "ativo total / passivo exigível", 150),
  ],
  dataQuality: {
    source: ["base-sintetica.xlsx"],
    importedAt: "2026-01-01T00:00:00.000Z",
    baseCutoffDate: "2026-01-01",
    warnings: [],
    audit: {
      expenseSource: "base-sintetica.xlsx",
      expenseRows: 4,
      budgetRows: 4,
      budgetStructure: "Grupo Omie",
      revenueMonths: [...MONTHS],
      revenueChannels: ["Canal Sintético"],
      indicatorLastDate: "2026-06-30",
      revenueLayout: "monthly-matrix-with-goals-v2",
    },
  },
  debtProjection: {
    institutions: ["Instituição Sintética"],
    months: MONTHS.slice(0, MOVEMENT_THROUGH + 1).map((_, index) => {
      const month = String(index + 1).padStart(2, "0");
      const total = 100000 - index * 5000;

      return {
        month: `2026-${month}`,
        values: [total],
        total,
      };
    }),
  },
};
