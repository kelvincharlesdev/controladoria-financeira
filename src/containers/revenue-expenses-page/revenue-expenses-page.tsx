"use client";

import { useState } from "react";

import { ExpenseDiagnostics } from "@/blocks/expense-diagnostics";
import { ExpenseTrend } from "@/blocks/expense-trend";
import { RevenueChannels } from "@/blocks/revenue-channels";
import { RevenueCompare } from "@/blocks/revenue-compare";
import { RevenueEquilibrium } from "@/blocks/revenue-equilibrium";
import { RevenueExpensesFilters } from "@/blocks/revenue-expenses-filters";
import { RevenueExpensesKpis } from "@/blocks/revenue-expenses-kpis";
import { useRevenueExpensesView } from "@/hooks";

export function RevenueExpensesPage() {
  const [start, setStart] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [dre, setDre] = useState("all");

  const view = useRevenueExpensesView({ start, end, dre });
  const optionIndexes = new Set(view.monthOptions.map((option) => option.index));
  const startValue = start !== null && optionIndexes.has(start) ? start : view.start;
  const endValue = end !== null && optionIndexes.has(end) ? end : view.end;

  return (
    <section aria-label="Faturamento X Despesas" className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Faturamento X Despesas
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          Visão executiva do faturamento e das despesas, com resultado acumulado, eficiência,
          evolução mensal e concentração dos gastos.
        </p>
      </div>

      <RevenueExpensesFilters
        start={startValue}
        end={endValue}
        monthOptions={view.monthOptions}
        dre={view.dre}
        dreOptions={view.dreOptions}
        onStartChange={setStart}
        onEndChange={setEnd}
        onDreChange={setDre}
      />

      <RevenueExpensesKpis data={view.executive} />

      <RevenueCompare
        rows={view.comparison.rows}
        labels={view.comparisonLabels}
        highlights={view.highlights}
        pill={view.pill}
        insights={view.compareInsights}
      />

      <RevenueChannels channels={view.channels} hasTargets={view.channelTotals.hasTargets} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ExpenseTrend
            labels={view.expenseSeries.months}
            actual={view.expenseSeries.actual}
            moving={view.expenseSeries.moving}
          />
        </div>
        <ExpenseDiagnostics insights={view.expenseInsights} />
      </div>

      <RevenueEquilibrium data={view.equilibrium} />
    </section>
  );
}
