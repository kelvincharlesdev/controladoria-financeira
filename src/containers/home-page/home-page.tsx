"use client";

import { useState } from "react";

import {
  HomeChartPanel,
  budgetActualChart,
  delinquencyChart,
  revenueExpenseChart,
} from "@/blocks/home-chart-panel";
import { HomeIndicators } from "@/blocks/home-indicators";
import { HomeKpis } from "@/blocks/home-kpis";
import { HomePeriod } from "@/blocks/home-period";
import { useActiveMonths, useHomeView } from "@/hooks";

import { applyEndChange, applyStartChange, effectiveEndIndex } from "./period";

export interface HomePageProps {
  onNavigate?: (key: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const activeMonths = useActiveMonths();
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState<number | null>(null);
  const effectiveEnd = effectiveEndIndex(start, end, activeMonths);
  const view = useHomeView(start, effectiveEnd);

  const handleStartChange = (next: number) => {
    const selection = applyStartChange(start, effectiveEnd, next);
    setStart(selection.start);
    if (selection.end !== effectiveEnd) setEnd(selection.end);
  };

  const handleEndChange = (next: number) => {
    const selection = applyEndChange(start, effectiveEnd, next);
    setEnd(selection.end);
    if (selection.start !== start) setStart(selection.start);
  };

  return (
    <section aria-label="Início" className="flex flex-col gap-5">
      <h1 className="sr-only">Início</h1>
      <HomePeriod
        start={start}
        end={effectiveEnd}
        onStartChange={handleStartChange}
        onEndChange={handleEndChange}
      />
      <HomeKpis totals={view.totals} monthCount={view.monthCount} />
      <div className="grid gap-5 lg:grid-cols-2">
        <HomeChartPanel
          title="Faturamento x Despesas"
          subtitle="Evolução mensal (R$)"
          actionLabel="Abrir análise ↗"
          actionAriaLabel="Abrir análise de Faturamento x Despesas"
          onAction={() => onNavigate?.("despesas")}
          chart={revenueExpenseChart(
            view.monthLabels,
            view.revenueExpense.revenue,
            view.revenueExpense.expense,
          )}
        />
        <HomeChartPanel
          title="Orçamento x Realizado"
          subtitle="Evolução mensal (R$)"
          actionLabel="Abrir análise ↗"
          actionAriaLabel="Abrir análise de Orçamento x Realizado"
          onAction={() => onNavigate?.("orcamento")}
          chart={budgetActualChart(
            view.monthLabels,
            view.budgetActual.budget,
            view.budgetActual.actual,
          )}
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <HomeIndicators
          indicators={view.indicators}
          onViewAll={() => onNavigate?.("indicadores")}
        />
        <HomeChartPanel
          title="Inadimplência Revendedores"
          subtitle="Percentual devolvido e valor financeiro por mês"
          actionLabel="Ver inadimplência ↗"
          actionAriaLabel="Ver Inadimplência Revendedores"
          onAction={() => onNavigate?.("cheques")}
          chart={delinquencyChart(
            view.monthLabels,
            view.delinquency.returned,
            view.delinquency.rate,
          )}
        />
      </div>
    </section>
  );
}
