import { describe, expect, it } from "vitest";

import type { ManagerialMonthRow } from "./debt";
import {
  delinquencyRisk,
  evaluateDebtHealth,
  indicatorTargetStatus,
} from "./health";

const makeRow = (overrides: Partial<ManagerialMonthRow>): ManagerialMonthRow => ({
  month: "Janeiro",
  index: 0,
  revenue: 0,
  totalExpenses: 0,
  investments: 0,
  investmentBudget: 0,
  revolvingDebt: 0,
  loanPrincipal: 0,
  loanInterest: 0,
  debtService: 0,
  generationBeforeInvestments: null,
  investmentPressure: null,
  investmentCoverage: null,
  generationBeforeDebt: null,
  debtPressure: null,
  debtCoverage: null,
  ...overrides,
});

describe("health rules", () => {
  it("classifies indicator values against the target range", () => {
    const indicator = { min: 2.5, max: 3.2 };

    expect(indicatorTargetStatus(indicator, 3)).toEqual({ key: "good", label: "Na meta" });
    expect(indicatorTargetStatus(indicator, 2)).toEqual({
      key: "critical",
      label: "Abaixo da meta",
    });
    expect(indicatorTargetStatus(indicator, 2.4)).toEqual({
      key: "warning",
      label: "Próximo do mínimo",
    });
    expect(indicatorTargetStatus({ min: 2.5, max: 3.2 }, 4.2)).toEqual({
      key: "warning",
      label: "Acima da faixa",
    });
  });

  it("classifies delinquency risk thresholds", () => {
    expect(delinquencyRisk(0.06)).toEqual({ key: "critical", label: "Crítico" });
    expect(delinquencyRisk(0.04)).toEqual({ key: "warning", label: "Atenção" });
    expect(delinquencyRisk(0.03)).toEqual({ key: "good", label: "Controlado" });
  });

  it("marks healthy debt as eligible for new debt", () => {
    const health = evaluateDebtHealth({
      rows: [
        makeRow({ index: 0, revenue: 1000, debtService: 40, generationBeforeDebt: 64 }),
        makeRow({
          month: "Fevereiro",
          index: 1,
          revenue: 1000,
          debtService: 40,
          generationBeforeDebt: 64,
        }),
      ],
      referenceMonthIndex: 2,
    });

    expect(health.pressure).toBeCloseTo(0.04, 12);
    expect(health.coverage).toBeCloseTo(1.6, 12);
    expect(health.healthy).toBe(true);
    expect(health.newDebtEligible).toBe(true);
    expect(health.weakMonths).toEqual([]);
  });

  it("blocks new debt when pressure exceeds the limit", () => {
    const health = evaluateDebtHealth({
      rows: [
        makeRow({ index: 0, revenue: 1000, debtService: 170, generationBeforeDebt: 278.8 }),
      ],
      referenceMonthIndex: 1,
    });

    expect(health.pressure).toBeCloseTo(0.17, 12);
    expect(health.coverage).toBeCloseTo(1.64, 12);
    expect(health.healthy).toBe(false);
    expect(health.newDebtEligible).toBe(false);
  });

  it("keeps debt healthy but blocks new debt on a weak month", () => {
    const health = evaluateDebtHealth({
      rows: [
        makeRow({ index: 0, revenue: 1000, debtService: 40, generationBeforeDebt: 36 }),
        makeRow({
          month: "Fevereiro",
          index: 1,
          revenue: 1000,
          debtService: 40,
          generationBeforeDebt: 64,
        }),
      ],
      referenceMonthIndex: 2,
    });

    expect(health.healthy).toBe(true);
    expect(health.newDebtEligible).toBe(false);
    expect(health.weakMonths).toEqual(["Janeiro"]);
  });
});
