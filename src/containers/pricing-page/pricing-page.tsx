"use client";

import { useState } from "react";

import { PricingComposition } from "@/blocks/pricing-composition";
import { PricingPeriod } from "@/blocks/pricing-period";
import { PricingRateio } from "@/blocks/pricing-rateio";
import { usePricingView } from "@/hooks";

const LABOR_SUBTITLE =
  "Considera exclusivamente as 19 categorias de Despesas com Pessoal informadas para o Rateio 1.";
const LABOR_NOTE =
  "Cálculo: média mensal de Despesas com Pessoal ÷ peças produzidas/vendidas no mês.";
const OTHER_SUBTITLE = "Considera exclusivamente as categorias informadas para o Rateio 2.";
const OTHER_NOTE =
  "Cálculo: média mensal das despesas elegíveis ÷ peças produzidas/vendidas no mês.";

export function PricingPage() {
  const [start, setStart] = useState(3);
  const [end, setEnd] = useState(8);
  const view = usePricingView(start, end);

  return (
    <div className="flex flex-col gap-5">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Precificação</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          Rateio gerencial de despesas por peça, usando a mesma base de despesas importada no
          dashboard.
        </p>
      </section>

      <PricingPeriod
        start={start}
        end={end}
        count={view.count}
        onStartChange={setStart}
        onEndChange={setEnd}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <PricingRateio
          title="Rateio 1 — Mão de Obra"
          subtitle={LABOR_SUBTITLE}
          total={view.laborTotal}
          average={view.laborAverage}
          scenarios={view.laborScenarios}
          note={LABOR_NOTE}
        />
        <PricingRateio
          title="Demais Despesas"
          subtitle={OTHER_SUBTITLE}
          total={view.otherTotal}
          average={view.otherAverage}
          scenarios={view.otherScenarios}
          note={OTHER_NOTE}
        />
      </div>

      <PricingComposition groups={view.composition} />
    </div>
  );
}
