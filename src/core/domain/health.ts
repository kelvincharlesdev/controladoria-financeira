import { safeDivide, sum } from "@/core/format";

import type { Indicator } from "@/types";
import type { ManagerialMonthRow } from "./debt";

export const DELINQUENCY_GOOD_RATE = 0.03;
export const DELINQUENCY_CRITICAL_RATE = 0.05;
export const DEBT_MAX_PRESSURE = 0.05;
export const DEBT_MIN_COVERAGE = 1.2;
export const DEBT_WEAK_COVERAGE = 1;
export const DEBT_WARNING_PRESSURE = 0.1;

export interface HealthStatus {
  key: "good" | "warning" | "critical";
  label: string;
}

export interface DebtHealth {
  pressure: number | null;
  coverage: number | null;
  revenue: number;
  debtService: number;
  coverageDebtService: number;
  generation: number;
  averageDebt: number;
  averageRevenue: number;
  closedMonths: ManagerialMonthRow[];
  weakMonths: ManagerialMonthRow["month"][];
  healthy: boolean;
  warning: boolean;
  newDebtEligible: boolean;
  status: HealthStatus;
}

export function indicatorTargetStatus(
  indicator: Pick<Indicator, "min" | "max">,
  value: number,
): HealthStatus {
  if (indicator.min === null || indicator.max === null) {
    return { key: "warning", label: "Meta não definida" };
  }

  if (value >= indicator.min && value <= indicator.max) {
    return { key: "good", label: "Na meta" };
  }

  if (value < indicator.min) {
    const gap = safeDivide(indicator.min - value, indicator.min);

    return {
      key: gap > 0.12 ? "critical" : "warning",
      label: gap > 0.12 ? "Abaixo da meta" : "Próximo do mínimo",
    };
  }

  const excess = safeDivide(value - indicator.max, indicator.max);

  return {
    key: excess > 0.25 ? "warning" : "good",
    label: excess > 0.25 ? "Acima da faixa" : "Folga de liquidez",
  };
}

export function delinquencyRisk(rate: number | null | undefined): HealthStatus {
  if (rate === null || rate === undefined || !Number.isFinite(Number(rate))) {
    return { key: "warning", label: "Sem dados" };
  }

  if (rate > DELINQUENCY_CRITICAL_RATE) return { key: "critical", label: "Crítico" };
  if (rate > DELINQUENCY_GOOD_RATE) return { key: "warning", label: "Atenção" };

  return { key: "good", label: "Controlado" };
}

export function evaluateDebtHealth(params: {
  rows: readonly ManagerialMonthRow[];
  referenceMonthIndex: number;
}): DebtHealth {
  const { rows, referenceMonthIndex } = params;
  const closedMonths = rows.filter((row) => row.index < referenceMonthIndex);
  const revenueRows = closedMonths.filter((row) => row.revenue > 0);
  const debtRows = closedMonths.filter((row) => row.debtService > 0);
  const coverageRows = closedMonths.filter(
    (row) =>
      row.debtService > 0 &&
      row.generationBeforeDebt !== null &&
      Number.isFinite(Number(row.generationBeforeDebt)),
  );
  const revenue = sum(closedMonths.map((row) => row.revenue));
  const debtService = sum(closedMonths.map((row) => row.debtService));
  const coverageDebtService = sum(coverageRows.map((row) => row.debtService));
  const generation = sum(coverageRows.map((row) => Number(row.generationBeforeDebt)));
  const pressure = revenue > 0 ? safeDivide(debtService, revenue) : null;
  const coverage =
    coverageDebtService > 0 ? safeDivide(generation, coverageDebtService) : null;
  const averageDebt = debtRows.length ? debtService / debtRows.length : 0;
  const averageRevenue = revenueRows.length ? revenue / revenueRows.length : 0;
  const weakMonths = coverageRows.filter(
    (row) => Number(row.generationBeforeDebt) / row.debtService < DEBT_WEAK_COVERAGE,
  );
  const healthy =
    pressure !== null &&
    coverage !== null &&
    pressure <= DEBT_MAX_PRESSURE &&
    coverage >= DEBT_MIN_COVERAGE;
  const warning =
    pressure !== null &&
    coverage !== null &&
    pressure <= DEBT_WARNING_PRESSURE &&
    coverage >= DEBT_WEAK_COVERAGE;
  const newDebtEligible = healthy && weakMonths.length === 0;

  return {
    pressure,
    coverage,
    revenue,
    debtService,
    coverageDebtService,
    generation,
    averageDebt,
    averageRevenue,
    closedMonths,
    weakMonths: weakMonths.map((row) => row.month),
    healthy,
    warning,
    newDebtEligible,
    status: healthy
      ? { key: "good", label: "Saudável" }
      : warning
        ? { key: "warning", label: "Atenção" }
        : { key: "critical", label: "Crítico" },
  };
}
