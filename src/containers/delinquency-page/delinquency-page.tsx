"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { DelinquencyConcentration, delinquencyConcentrationChart } from "@/blocks/delinquency-concentration";
import { DelinquencyFilters } from "@/blocks/delinquency-filters";
import { DelinquencyInsights } from "@/blocks/delinquency-insights";
import { DelinquencyKpis } from "@/blocks/delinquency-kpis";
import { DelinquencyRanking } from "@/blocks/delinquency-ranking";
import { DelinquencyRecurringDialog } from "@/blocks/delinquency-recurring-dialog";
import { DelinquencyTrend, delinquencyMonthlyChart } from "@/blocks/delinquency-trend";
import { useDelinquencyView } from "@/hooks";
import type { DelinquencyRiskFilter } from "@/state/app-data/delinquency";

export function DelinquencyPage() {
  const [start, setStart] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [creditor, setCreditor] = useState("all");
  const [risk, setRisk] = useState<DelinquencyRiskFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const recurringTriggerRef = useRef<HTMLButtonElement | null>(null);

  const view = useDelinquencyView({ start, end, creditor, risk });
  const firstMonth = view.months[0] ?? "";
  const lastMonth = view.months.at(-1) ?? firstMonth;

  useEffect(() => {
    if (!selectedName) return;
    if (!view.recurring.rows.some((row) => row.creditor.name === selectedName)) {
      setSelectedName(null);
    }
  }, [selectedName, view.recurring.rows]);

  const openRecurring = useCallback(() => {
    setSelectedName(null);
    setDialogOpen(true);
  }, []);

  const closeRecurring = useCallback(() => {
    setSelectedName(null);
    setDialogOpen(false);
    recurringTriggerRef.current?.focus();
  }, []);

  return (
    <section aria-label="Inadimplência" className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Cheques devolvidos
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          Visão histórica de volume depositado, devoluções, reincidência e concentração por
          credor. Os alertas priorizam impacto financeiro e deterioração recente.
        </p>
      </div>

      <DelinquencyFilters
        start={view.start}
        end={view.end}
        monthOptions={view.monthOptions}
        creditor={creditor}
        creditorOptions={view.creditorOptions}
        risk={risk}
        onStartChange={setStart}
        onEndChange={setEnd}
        onCreditorChange={setCreditor}
        onRiskChange={setRisk}
      />

      <DelinquencyKpis
        data={{
          deposited: view.totals.deposited,
          returned: view.totals.returned,
          rate: view.totals.rate,
          rateLevel: view.rateLevel,
          recurring: view.recurringCount,
          monthCount: view.months.length,
        }}
        onOpenRecurring={openRecurring}
        recurringTriggerRef={recurringTriggerRef}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DelinquencyTrend
            trend={view.trend}
            chart={delinquencyMonthlyChart(view.monthly)}
          />
        </div>
        <DelinquencyInsights insights={view.insights} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <DelinquencyConcentration chart={delinquencyConcentrationChart(view.concentration)} />
        <DelinquencyRanking ranking={view.ranking} />
      </div>

      <DelinquencyRecurringDialog
        open={dialogOpen}
        firstMonth={firstMonth}
        lastMonth={lastMonth}
        summary={view.recurring}
        rows={view.recurring.rows}
        selectedName={selectedName}
        onSelect={setSelectedName}
        onClose={closeRecurring}
      />
    </section>
  );
}
