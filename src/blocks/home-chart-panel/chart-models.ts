import { formatCurrency, sum } from "@/core/format";
import type { ChartCanvasProps } from "@/components/chart-canvas";

export function revenueExpenseChart(
  labels: readonly string[],
  revenue: readonly number[],
  expense: readonly number[],
): ChartCanvasProps {
  return {
    ariaLabel: "Faturamento x Despesas — evolução mensal em reais",
    labels,
    series: [
      { label: "Faturamento", kind: "bar", data: revenue, color: "#0f4c5c" },
      { label: "Despesas", kind: "bar", data: expense, color: "#8ecae6" },
    ],
    axes: [{ id: "value", format: "compact", position: "left" }],
    summary: `Faturamento total ${formatCurrency(sum(revenue))}; despesas totais ${formatCurrency(sum(expense))} no período.`,
  };
}

export function budgetActualChart(
  labels: readonly string[],
  budget: readonly number[],
  actual: readonly number[],
): ChartCanvasProps {
  return {
    ariaLabel: "Orçamento x Realizado — evolução mensal em reais",
    labels,
    series: [
      { label: "Orçado", kind: "bar", data: budget, color: "#0f4c5c" },
      { label: "Realizado", kind: "bar", data: actual, color: "#8ecae6" },
    ],
    axes: [{ id: "value", format: "compact", position: "left" }],
    summary: `Orçado total ${formatCurrency(sum(budget))}; realizado total ${formatCurrency(sum(actual))} no período.`,
  };
}

export function delinquencyChart(
  labels: readonly string[],
  returned: readonly (number | null)[],
  rate: readonly (number | null)[],
): ChartCanvasProps {
  return {
    ariaLabel: "Inadimplência Revendedores — percentual devolvido e valor financeiro por mês",
    labels,
    series: [
      {
        label: "Taxa de devolução",
        kind: "line",
        data: rate.map((value) => (value === null ? null : value * 100)),
        color: "#245b8f",
        axis: "rate",
      },
      {
        label: "Valor devolvido",
        kind: "bar",
        data: returned,
        color: "#0f4c5c",
        axis: "value",
      },
    ],
    axes: [
      { id: "value", format: "compact", position: "left" },
      { id: "rate", format: "percent", position: "right" },
    ],
    summary: "Valor devolvido e taxa de devolução por mês.",
  };
}
