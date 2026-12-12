"use client";

import { useState } from "react";

import { BudgetActionPlan } from "@/blocks/budget-action-plan";
import { BudgetFilters } from "@/blocks/budget-filters";
import { BudgetInsights } from "@/blocks/budget-insights";
import { BudgetKpis } from "@/blocks/budget-kpis";
import { BudgetProjection } from "@/blocks/budget-projection";
import { BudgetTable } from "@/blocks/budget-table";
import { BudgetTrend } from "@/blocks/budget-trend";
import { useBudgetView } from "@/hooks";

export function BudgetPage() {
  const [start, setStart] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [dre, setDre] = useState("all");

  const view = useBudgetView({ start, end, dre });
  const optionIndexes = new Set(view.monthOptions.map((option) => option.index));
  const startValue = start !== null && optionIndexes.has(start) ? start : view.start;
  const endValue = end !== null && optionIndexes.has(end) ? end : view.end;

  return (
    <section aria-label="Orçamento x Realizado" className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Orçamento x realizado
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          Comparação entre os limites aprovados e o fechamento efetivo, com destaque para
          desvios materiais, recorrência e projeção de encerramento.
        </p>
      </div>

      <BudgetFilters
        start={startValue}
        end={endValue}
        monthOptions={view.monthOptions}
        dre={view.dre}
        dreOptions={view.dreOptions}
        onStartChange={setStart}
        onEndChange={setEnd}
        onDreChange={setDre}
      />

      <BudgetKpis kpis={view.kpis} />

      <BudgetProjection data={view.projection} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BudgetTrend
            months={view.trend.months}
            actual={view.trend.actual}
            budget={view.trend.budget}
          />
        </div>
        <BudgetInsights insights={view.insights} />
      </div>

      <BudgetActionPlan priorities={view.priorities} />

      <BudgetTable rows={view.groups} />
    </section>
  );
}
