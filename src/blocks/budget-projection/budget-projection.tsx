import { ChartCanvas } from "@/components/chart-canvas";
import { formatCurrency, formatPercent, safeDivide } from "@/core/format";

import { budgetCurveChart } from "./chart-models";

export type BudgetProjectionLevel = "good" | "warning" | "critical";
export type BudgetProjectionTone = "green" | "red" | "yellow";

export interface BudgetProjectionKpi {
  label: string;
  value: string;
  note: string;
  tone: BudgetProjectionTone;
}

export interface BudgetProjectionRiskGroup {
  name: string;
  actual: number;
  budget: number;
  projected: number;
  expectedToDate: number;
  gap: number;
  projectedGap: number;
  level: "critical" | "warning";
}

export interface BudgetProjectionInsight {
  kind: "awaiting-history" | "over-critical" | "over" | "within";
  level: BudgetProjectionLevel;
  projected: number | null;
  projectedExecution: number | null;
  allowedDaily: number | null;
  reduction: number | null;
  remainingDays: number;
}

export interface BudgetProjectionNumbers {
  projected: number | null;
  projectedDeviation: number | null;
  projectedExecution: number | null;
  remainingBudget: number;
  remainingDays: number;
  allowedDaily: number | null;
  paceAdjustment: number | null;
}

export interface BudgetProjectionDaily {
  labels: readonly string[];
  expected: readonly (number | null)[];
  actual: readonly (number | null)[];
  projected: readonly (number | null)[];
}

export interface BudgetProjectionData {
  visible: boolean;
  month: string | null;
  cutoffLabel: string | null;
  elapsedDays: number;
  daysInMonth: number;
  remainingDays: number;
  actual: number;
  budget: number;
  historicalExpenseAverage: number | null;
  closedMonthCount: number;
  projectionBasis: string;
  elapsedShare: number;
  curveGap: number;
  remainingBudget: number;
  projection: BudgetProjectionNumbers | null;
  daily: BudgetProjectionDaily | null;
  insight: BudgetProjectionInsight | null;
  groups: readonly BudgetProjectionRiskGroup[];
  emptyGroups: boolean;
}

export interface BudgetProjectionProps {
  data: BudgetProjectionData;
}

const INSIGHT_CLASSES: Record<BudgetProjectionLevel, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  critical: "border-red-200 bg-red-50 text-red-950",
};

const RISK_CLASSES: Record<"critical" | "warning", string> = {
  critical: "border-red-200 bg-red-50 text-red-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
};

export function buildProjectionKpis(data: BudgetProjectionData): BudgetProjectionKpi[] {
  const projected = data.projection?.projected ?? null;
  const projectedDeviation = data.projection?.projectedDeviation ?? null;
  const allowedDaily = data.projection?.allowedDaily ?? null;
  const paceAdjustment = data.projection?.paceAdjustment ?? null;
  const remainingBudget = data.projection?.remainingBudget ?? data.remainingBudget;
  const remainingDays = data.projection?.remainingDays ?? data.remainingDays;

  return [
    {
      label: "Consumo do orçamento",
      value: formatPercent(safeDivide(data.actual, data.budget)),
      note: `${formatPercent(data.elapsedShare)} do mês decorrido`,
      tone: data.curveGap > 0 ? "red" : "green",
    },
    {
      label: "Posição na curva",
      value: formatCurrency(Math.abs(data.curveGap)),
      note: data.curveGap > 0 ? "acima da curva esperada" : "abaixo da curva esperada",
      tone: data.curveGap > 0 ? "red" : "green",
    },
    {
      label: "Projeção de fechamento",
      value: projected === null ? "Aguardando histórico" : formatCurrency(projected),
      note:
        projected === null || projectedDeviation === null
          ? "Sem movimento atual ou histórico"
          : `${
              projectedDeviation > 0
                ? `${formatCurrency(projectedDeviation)} acima`
                : `${formatCurrency(Math.abs(projectedDeviation))} abaixo`
            } do orçamento · ${data.projectionBasis}`,
      tone:
        projectedDeviation === null ? "yellow" : projectedDeviation > 0 ? "red" : "green",
    },
    {
      label: "Limite diário restante",
      value: allowedDaily === null ? "—" : formatCurrency(Math.max(0, allowedDaily)),
      note:
        remainingBudget < 0
          ? "Orçamento já ultrapassado"
          : `${remainingDays} dias restantes`,
      tone:
        remainingBudget < 0 || (paceAdjustment !== null && paceAdjustment < 0)
          ? "red"
          : "green",
    },
  ];
}

export function buildProjectionInsightContent(params: {
  insight: BudgetProjectionInsight;
  data: BudgetProjectionData;
}): { title: string; text: string } {
  const { insight, data } = params;
  const projected = insight.projected ?? data.projection?.projected ?? 0;
  const projectedDeviation = data.projection?.projectedDeviation ?? 0;
  const allowedDaily = insight.allowedDaily;
  const cutoffLabel = data.cutoffLabel ?? "";
  const month = data.month ?? "";

  switch (insight.kind) {
    case "awaiting-history":
      return {
        title: "Projeção aguardando base histórica",
        text: "Ainda não há despesas realizadas no mês nem histórico fechado suficiente para estimar o fechamento.",
      };
    case "over-critical":
    case "over":
      return {
        title:
          insight.kind === "over-critical"
            ? "Risco elevado de estouro"
            : "Ritmo atual projeta estouro",
        text: `Mantido o ritmo médio até ${cutoffLabel}, ${month} tende a fechar em ${formatCurrency(
          projected,
        )} (${formatPercent(insight.projectedExecution ?? 0)} do orçamento). Para voltar ao limite, as novas despesas precisam ficar em média até ${formatCurrency(
          Math.max(0, allowedDaily ?? 0),
        )}/dia${
          insight.reduction !== null && insight.reduction > 0
            ? `, uma redução de aproximadamente ${formatPercent(
                insight.reduction,
              )} frente ao ritmo observado`
            : ""
        }.`,
      };
    case "within":
      return {
        title: "Curva compatível com o orçamento",
        text: `Mantido o ritmo médio até ${cutoffLabel}, ${month} tende a fechar em ${formatCurrency(
          projected,
        )}, com folga projetada de ${formatCurrency(
          Math.abs(projectedDeviation),
        )}. O limite médio disponível para os ${insight.remainingDays} dias restantes é ${
          allowedDaily === null
            ? "—"
            : formatCurrency(Math.max(0, allowedDaily))
        }/dia.`,
      };
  }
}

export function buildCurveGroupContent(
  group: BudgetProjectionRiskGroup,
  elapsedShare: number,
): string {
  return `Projeção de ${formatCurrency(group.projected)} · ${formatCurrency(
    group.projectedGap,
  )} acima do orçamento. Até o corte, consumiu ${formatPercent(
    safeDivide(group.actual, group.budget),
  )} do limite com ${formatPercent(elapsedShare)} do mês decorrido.`;
}

export function BudgetProjection({ data }: BudgetProjectionProps) {
  if (!data.visible) return null;

  const kpis = buildProjectionKpis(data);
  const insight = data.insight
    ? buildProjectionInsightContent({ insight: data.insight, data })
    : null;
  const chart = data.daily ? budgetCurveChart(data.daily) : null;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Projeção linear do mês em andamento
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
          {data.month}/2026 · curva gerencial até {data.cutoffLabel}. A data de corte usa
          a última medição disponível dos indicadores no mês; na ausência dela, usa a data
          atual. Projeção por ritmo observado ou, sem movimento no mês, pela média dos
          meses fechados.
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((card) => (
          <article
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4"
            style={{
              borderTopColor:
                card.tone === "red" ? "#ff1744" : card.tone === "yellow" ? "#eab308" : "#16856b",
              borderTopWidth: 4,
            }}
          >
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              {card.label}
            </span>
            <span className="mt-2 block break-words text-xl font-semibold tracking-tight text-slate-900">
              {card.value}
            </span>
            <span className="mt-1 block text-xs leading-5 text-slate-500">{card.note}</span>
          </article>
        ))}
      </div>

      <div className={chart ? "mt-4 grid gap-5 lg:grid-cols-3" : "mt-4"}>
        {chart ? (
          <div className="lg:col-span-2">
            <ChartCanvas {...chart} />
          </div>
        ) : null}
        <div className="flex flex-col gap-3">
          {insight && data.insight ? (
            <div className={`rounded-xl border p-4 ${INSIGHT_CLASSES[data.insight.level]}`}>
              <strong className="block text-sm font-semibold">{insight.title}</strong>
              <span className="mt-1 block text-sm leading-6">{insight.text}</span>
            </div>
          ) : null}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
            <strong className="block text-sm font-semibold">Como ler a curva</strong>
            <span className="mt-1 block text-sm leading-6">
              A linha esperada distribui o orçamento linearmente pelos dias do mês.
              Pagamentos concentrados podem deslocar temporariamente a curva; por isso a
              projeção é um sinal de gestão, não um fechamento contábil.
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {data.groups.length ? (
              data.groups.map((group, index) => (
                <div
                  key={group.name}
                  className={`rounded-xl border p-4 ${RISK_CLASSES[group.level]}`}
                >
                  <strong className="block text-sm font-semibold">
                    {index + 1}. {group.name}
                  </strong>
                  <span className="mt-1 block text-sm leading-6">
                    {buildCurveGroupContent(group, data.elapsedShare)}
                  </span>
                </div>
              ))
            ) : (
              <div className={`rounded-xl border p-4 ${INSIGHT_CLASSES.good}`}>
                <strong className="block text-sm font-semibold">
                  Nenhum grupo projeta estouro
                </strong>
                <span className="mt-1 block text-sm leading-6">
                  No ritmo linear atual, os grupos analisados permanecem dentro dos
                  respectivos limites mensais.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
