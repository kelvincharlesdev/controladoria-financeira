"use client";

import { DebtAnalysisKpis } from "@/blocks/debt-analysis-kpis";
import { DebtAnnualSummary } from "@/blocks/debt-annual-summary";
import { DebtDetailFlow } from "@/blocks/debt-detail-flow";
import { DebtHealthCard } from "@/blocks/debt-health-card";
import { DebtInstitutionExposure } from "@/blocks/debt-institution-exposure";
import { DebtMethodNote } from "@/blocks/debt-method-note";
import { DebtMonthlyTable } from "@/blocks/debt-monthly-table";
import { DebtNewDebtCard } from "@/blocks/debt-new-debt-card";
import {
  DebtProjectionCharts,
  debtCommitmentChart,
  debtInstitutionChart,
} from "@/blocks/debt-projection-charts";
import { DebtProjectionKpis } from "@/blocks/debt-projection-kpis";
import { DebtTargetCard } from "@/blocks/debt-target-card";
import { useDebtView } from "@/hooks";

const PROJECTION_SUBTITLE =
  "Evolução dos compromissos financeiros previstos de novembro/2026 a janeiro/2030.";

const CRITERION_NOTE =
  "os valores representam parcelas previstas conforme os contratos informados na planilha. A projeção não considera novas contratações, antecipações, renegociações ou alterações futuras dos contratos. A capacidade de assumir novas dívidas deve ser avaliada em conjunto com a geração operacional de caixa, capital de giro, liquidez e demais obrigações.";

export function DebtPage() {
  const view = useDebtView();
  const projection = view.projection;

  return (
    <section aria-label="Gestão do Endividamento" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Gestão do endividamento
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Análise gerencial atualizada conforme os dados importados, incluindo meses parciais. A
            leitura combina pressão sobre o faturamento, geração estimada de caixa e capacidade de
            suportar novas parcelas.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          {view.analysis.periodPill}
        </span>
      </div>

      <DebtAnalysisKpis kpis={view.analysis.kpis} />

      <div className="grid gap-4 lg:grid-cols-3">
        <DebtHealthCard
          subtitle={view.analysis.healthSubtitle}
          tone={view.analysis.health.tone}
          healthy={view.analysis.health.healthy}
          headline={view.analysis.health.headline}
          copy={view.analysis.health.copy}
          averages={view.analysis.health.averages}
        />
        <DebtTargetCard />
        <DebtNewDebtCard
          allowed={view.analysis.newDebt.allowed}
          headline={view.analysis.newDebt.headline}
          copy={view.analysis.newDebt.copy}
        />
      </div>

      <DebtMonthlyTable rows={view.analysis.monthlyRows} />

      <DebtMethodNote note={view.analysis.methodNote} />

      <section
        aria-label="Projeção de parcelas contratadas"
        className="flex flex-col gap-4"
      >
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Projeção de parcelas contratadas
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            {PROJECTION_SUBTITLE}
          </p>
        </div>

        {projection ? (
          <>
            <DebtProjectionKpis kpis={projection.kpis} />
            <DebtProjectionCharts
              line={debtCommitmentChart(projection.lineChart)}
              institution={debtInstitutionChart(projection.institutionChart)}
            />
            <DebtAnnualSummary rows={projection.yearRows} />
            <DebtInstitutionExposure rows={projection.institutionRows} />
            <DebtDetailFlow
              institutions={projection.detail.institutions}
              rows={projection.detail.rows}
            />
          </>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-4 text-sm leading-6 text-slate-600">
            Projeção de parcelas indisponível: importe a planilha com a Gestão de Endividamento
            para visualizar os compromissos futuros.
          </p>
        )}

        <p className="px-1 text-xs leading-6 text-slate-500">
          <strong>Critério de análise:</strong> {CRITERION_NOTE}
        </p>
      </section>
    </section>
  );
}
