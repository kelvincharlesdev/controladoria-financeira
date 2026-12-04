import { describe, expect, it } from "vitest";

import type { ParsedImportData } from "@/types";

import { buildImportConsistencyWarnings, validateParsedData } from "./validate";

const months = (value: number) => Array.from({ length: 12 }, () => value);
const monthly = (index: number, value: number) => {
  const values = Array(12).fill(0);
  values[index] = value;
  return values;
};
const nullableMonthly = (index: number, value: number) => {
  const values: (number | null)[] = Array(12).fill(null);
  values[index] = value;
  return values;
};

function completeData(): ParsedImportData {
  return {
    revenue: {
      months: ["Janeiro"],
      channels: [
        {
          channel: "Atacado",
          months: [{ month: "Janeiro", revenue: 100, target: 80 }],
        },
      ],
      totals: [{ month: "Janeiro", revenue: 100, target: 80 }],
      hasTargets: true,
      sourceLayout: "monthly-matrix-with-goals-v2",
      reconciliation: [],
      targetReconciliation: [],
      targetMapping: [],
    },
    delinquency: [
      {
        month: "Janeiro",
        creditors: [{ name: "Credor A", deposited: 10, returned: 0 }],
      },
    ],
    expenseGroups: [
      { dre: "Administrativas", category: "Aluguel", actual: monthly(0, 10) },
    ],
    budgetGroups: [
      {
        dre: "Administrativas",
        category: "Aluguel",
        actual: months(0),
        budget: months(5),
        annualBudget: 60,
        share: 0,
      },
    ],
    budgetActualGroups: [
      {
        dre: "Administrativas",
        category: "Administrativas",
        actual: monthly(0, 10),
      },
    ],
    indicators: [
      {
        id: "current",
        name: "Liquidez Corrente",
        min: 2.5,
        max: 3.2,
        formula: "Ativo Circulante / Passivo Circulante",
        values: nullableMonthly(0, 2.6),
        history: [{ date: "2026-01-31T00:00:00.000Z", value: 2.6 }],
      },
    ],
  };
}

describe("validateParsedData", () => {
  it("accepts complete data", () => {
    expect(validateParsedData(completeData())).toEqual([]);
  });

  it("reports a missing source for each required entity", () => {
    const cases: [keyof ParsedImportData, string][] = [
      ["expenseGroups", "validation-expenses"],
      ["budgetGroups", "validation-budget"],
      ["budgetActualGroups", "validation-budget-actual"],
      ["indicators", "validation-indicators"],
      ["delinquency", "validation-delinquency"],
      ["revenue", "validation-revenue"],
    ];

    cases.forEach(([field, code]) => {
      const data = completeData();
      (data as Record<string, unknown>)[field] = undefined;

      expect(validateParsedData(data).map((error) => error.code)).toContain(code);
    });
  });

  it("rejects malformed actual labels", () => {
    const data = completeData();
    data.budgetActualGroups[0].category = "123";

    expect(validateParsedData(data).map((error) => error.code)).toContain(
      "validation-malformed-labels",
    );
  });

  it("rejects duplicate normalized budget keys", () => {
    const data = completeData();
    data.budgetGroups = [
      {
        dre: "Despesa com Viagens",
        category: "Despesa com Viagens",
        actual: months(0),
        budget: months(1),
      },
      {
        dre: "Viagem",
        category: "Viagem",
        actual: months(0),
        budget: months(1),
      },
    ];

    expect(validateParsedData(data).map((error) => error.code)).toContain(
      "validation-duplicate-budget",
    );
  });

  it("reports no compatible data", () => {
    expect(validateParsedData(null)[0]?.code).toBe("validation-no-data");
  });
});

describe("buildImportConsistencyWarnings", () => {
  it("warns on revenue reconciliation drift", () => {
    const data = completeData();
    data.revenue.reconciliation = [
      { month: "Janeiro", channelsTotal: 100, total: 200, difference: 100 },
    ];

    expect(buildImportConsistencyWarnings(data)[0]).toContain(
      "Faturamento Janeiro",
    );
  });

  it("warns when an expense month lacks revenue, delinquency, or indicators", () => {
    const data = completeData();
    data.revenue.totals = [{ month: "Fevereiro", revenue: 100, target: null }];
    data.delinquency = [];
    data.indicators = [];

    const warnings = buildImportConsistencyWarnings(data);

    expect(warnings).toContain(
      "Janeiro: há despesas/realizado, mas o faturamento ainda não foi informado.",
    );
    expect(warnings).toContain(
      "Janeiro: não há dados de inadimplência com movimento identificado.",
    );
    expect(warnings).toContain(
      "Janeiro: não há indicador financeiro válido identificado.",
    );
  });

  it("warns on an atypical indicator change", () => {
    const data = completeData();
    data.indicators[0].history = [
      { date: "2026-01-31T00:00:00.000Z", value: 1 },
      { date: "2026-02-28T00:00:00.000Z", value: 2 },
    ];

    expect(buildImportConsistencyWarnings(data)[0]).toContain(
      "Liquidez Corrente: variação semanal atípica",
    );
  });

  it("deduplicates identical warnings", () => {
    const data = completeData();
    data.revenue.reconciliation = [
      { month: "Janeiro", channelsTotal: 100, total: 200, difference: 100 },
      { month: "Janeiro", channelsTotal: 100, total: 200, difference: 100 },
    ];

    expect(buildImportConsistencyWarnings(data)).toHaveLength(1);
  });
});
