import { ChartCanvas } from "@/components/chart-canvas";

import { budgetTrendChart } from "./chart-models";

export interface BudgetTrendProps {
  months: readonly string[];
  actual: readonly number[];
  budget: readonly number[];
}

export function BudgetTrend({ months, actual, budget }: BudgetTrendProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Orçamento e realizado por mês</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Desvio absoluto e comportamento de execução mensal.
      </p>
      <div className="mt-4">
        <ChartCanvas {...budgetTrendChart(months, actual, budget)} />
      </div>
    </section>
  );
}
