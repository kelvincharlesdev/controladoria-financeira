"use client";

import { useState } from "react";

import { IndicatorFilters } from "@/blocks/indicator-filters";
import { IndicatorHistory } from "@/blocks/indicator-history";
import { IndicatorInsights } from "@/blocks/indicator-insights";
import { IndicatorKpis } from "@/blocks/indicator-kpis";
import { IndicatorTrend } from "@/blocks/indicator-trend";
import { ManagerialInsights } from "@/blocks/managerial-insights";
import { ManagerialKpis } from "@/blocks/managerial-kpis";
import { ManagerialPressure } from "@/blocks/managerial-pressure";
import { useIndicatorsView } from "@/hooks";
import type { IndicatorHistoryMode, IndicatorRange } from "@/state/app-data/indicators";

export function IndicatorsPage() {
  const [indicatorId, setIndicatorId] = useState<string | null>(null);
  const [range, setRange] = useState<IndicatorRange>(12);
  const [historyMode, setHistoryMode] = useState<IndicatorHistoryMode>("monthly");
  const [managerialMonth, setManagerialMonth] = useState<number | null>(null);

  const view = useIndicatorsView({ indicatorId, range, historyMode, managerialMonth });

  return (
    <section aria-label="Indicadores" className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Indicadores financeiros
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          Visão executiva da operação, investimentos, pressão sobre empréstimos e liquidez para
          apoio à tomada de decisão.
        </p>
      </div>

      <IndicatorKpis kpis={view.kpis} />

      <IndicatorFilters
        indicatorId={view.selectedIndicatorId}
        range={range}
        indicatorOptions={view.indicatorOptions}
        onIndicatorChange={setIndicatorId}
        onRangeChange={setRange}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <IndicatorTrend trend={view.trend} />
        </div>
        <IndicatorInsights insights={view.insights} />
      </div>

      <IndicatorHistory
        mode={historyMode}
        columns={view.history.columns}
        weekly={view.history.weekly}
        monthly={view.history.monthly}
        onModeChange={setHistoryMode}
      />

      <ManagerialKpis
        monthOptions={view.managerial.monthOptions}
        selectedMonth={view.managerial.selectedMonth}
        kpis={view.managerial.kpis}
        emptyLabel={view.managerial.emptyLabel}
        onMonthChange={setManagerialMonth}
      />

      <ManagerialPressure chart={view.managerial.chart} />

      <ManagerialInsights insights={view.managerial.insights} />
    </section>
  );
}
