import { ChartCanvas } from "@/components/chart-canvas";
import { formatCurrency } from "@/core/format";

import { revenueEquilibriumChart } from "./chart-models";

export type EquilibriumLevel = "good" | "warning" | "critical" | "neutral";

export interface EquilibriumFutureData {
  month: string;
  forecast: number | null;
  required: number | null;
  target: number | null;
  budget: number;
}

export interface EquilibriumDailyData {
  labels: readonly string[];
  budget: readonly (number | null)[];
  actual: readonly (number | null)[];
  forecast: readonly (number | null)[];
  required: readonly (number | null)[];
}

export interface RevenueEquilibriumData {
  currentMonth: string;
  daysInMonth: number;
  elapsedDays: number;
  realized: number;
  forecast: number | null;
  target: number | null;
  budget: number;
  budgetGap: number | null;
  projectedResult: number | null;
  projectedDeficit: number;
  historicalLabel: string;
  future: readonly EquilibriumFutureData[];
  daily: EquilibriumDailyData;
  targetReading: string;
  futureSummary: string;
}

export interface EquilibriumSummaryCard {
  label: string;
  value: string;
  note: string;
  level: EquilibriumLevel;
}

const LEVEL_TEXT: Record<EquilibriumLevel, string> = {
  good: "text-emerald-700",
  warning: "text-amber-700",
  critical: "text-red-600",
  neutral: "text-slate-900",
};

const INSIGHT_CLASSES: Record<EquilibriumLevel, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  critical: "border-red-200 bg-red-50 text-red-950",
  neutral: "border-slate-200 bg-slate-50 text-slate-900",
};

export function buildEquilibriumSummaryCards(
  data: RevenueEquilibriumData,
): EquilibriumSummaryCard[] {
  const forecast = data.forecast;
  const gap = data.budgetGap;

  return [
    {
      label: `Faturamento realizado — ${data.currentMonth}`,
      value: formatCurrency(data.realized),
      note: `${data.elapsedDays} de ${data.daysInMonth} dias corridos considerados`,
      level: "neutral",
    },
    {
      label: "Projeção de fechamento",
      value: forecast === null ? "Aguardando faturamento" : formatCurrency(forecast),
      note: `Histórico anual + últimos 3 meses + ritmo de ${data.currentMonth}`,
      level: forecast === null ? "neutral" : gap !== null && gap >= 0 ? "good" : "warning",
    },
    {
      label: `Meta orçamentária — ${data.currentMonth}`,
      value: data.target === null ? "Não informada" : formatCurrency(data.target),
      note: "Meta de faturamento importada da planilha-base",
      level: "neutral",
    },
    {
      label: "Diferença para a meta",
      value: gap === null ? "Indisponível" : formatCurrency(gap),
      note:
        gap === null
          ? "Aguardando projeção e meta"
          : gap >= 0
            ? "Tendência acima da meta"
            : "Tendência abaixo da meta",
      level: gap === null ? "neutral" : gap >= 0 ? "good" : "critical",
    },
  ];
}

function signedGap(prefix: string, value: number): string {
  return `${prefix}${value >= 0 ? "+" : "−"}${formatCurrency(Math.abs(value))}`;
}

export function buildEquilibriumInsightContent(data: RevenueEquilibriumData): {
  level: EquilibriumLevel;
  title: string;
  text: string;
}[] {
  const forecast = data.forecast;

  return [
    {
      level: data.budgetGap !== null && data.budgetGap >= 0 ? "good" : "warning",
      title: `Leitura da projeção — ${data.currentMonth}`,
      text: `${data.targetReading} ${
        forecast === null
          ? "Aguardando atualização do faturamento parcial."
          : `Realizado: ${formatCurrency(data.realized)}; fechamento estimado: ${formatCurrency(
              forecast,
            )}.`
      } A base histórica considera 40% da média dos meses fechados e 60% da média dos três últimos meses fechados; a tendência do mês atual ganha peso conforme avançam os dias corridos.`,
    },
    {
      level: data.projectedDeficit === 0 ? "good" : "warning",
      title: "Quanto precisamos vender para zerar até dezembro",
      text: `Resultado operacional projetado ao fim de ${data.currentMonth}: ${
        data.projectedResult === null ? "indisponível" : formatCurrency(data.projectedResult)
      }. ${
        data.projectedDeficit > 0
          ? `Déficit projetado a recuperar: ${formatCurrency(data.projectedDeficit)}.`
          : "A projeção indica resultado acumulado não negativo ao fim do mês."
      } ${data.futureSummary}`,
    },
    {
      level: "neutral",
      title: "Premissas",
      text: `${data.historicalLabel}. Os meses futuros combinam a base histórica com a tendência projetada do mês atual. A meta mensal considera o orçamento integral de despesas e distribui/recalcula a recuperação necessária mês a mês, incorporando eventuais diferenças da projeção anterior. O mês corrente pode estar parcial: o resultado realizado e a projeção de fechamento são leituras diferentes. A ausência de faturamento informado não impede a estimativa quando há histórico fechado. A curva diária é interpolada a partir do total mensal informado, não representa vendas diárias reais.`,
    },
  ];
}

export function RevenueEquilibrium({ data }: { data: RevenueEquilibriumData }) {
  const cards = buildEquilibriumSummaryCards(data);
  const insights = buildEquilibriumInsightContent(data);
  const chart = revenueEquilibriumChart(data.daily);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">
        Projeção de faturamento — histórico e realizado
      </h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Combina o histórico fechado de 2026 com a tendência do mês atual e mostra, por mês, quanto
        precisamos faturar para chegar ao resultado operacional zero em dezembro.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <article key={card.label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              {card.label}
            </span>
            <strong className={`mt-1 block text-lg font-semibold ${LEVEL_TEXT[card.level]}`}>
              {card.value}
            </strong>
            <small className="mt-1 block text-xs leading-5 text-slate-500">{card.note}</small>
          </article>
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.future.length ? (
          data.future.map((row) => {
            const gap =
              row.forecast === null || row.required === null ? null : row.forecast - row.required;

            return (
              <article
                key={row.month}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Meta para equilíbrio — {row.month}
                </span>
                <strong className="mt-1 block text-lg font-semibold text-slate-900">
                  {row.required === null ? "Indisponível" : formatCurrency(row.required)}
                </strong>
                <small className="mt-1 block text-xs leading-5 text-slate-500">
                  Projeção histórica:{" "}
                  {row.forecast === null ? "aguardando base" : formatCurrency(row.forecast)}
                </small>
                <small className="mt-1 block text-xs leading-5 text-slate-500">
                  Meta orçamentária de faturamento:{" "}
                  {row.target === null ? "não informada" : formatCurrency(row.target)}
                </small>
                <small className="mt-1 block text-xs leading-5 text-slate-500">
                  Orçamento de despesas: {formatCurrency(row.budget)}
                </small>
                <small
                  className={`mt-1 block text-xs leading-5 ${
                    row.forecast === null || row.target === null
                      ? "text-slate-500"
                      : row.forecast >= row.target
                        ? "text-emerald-700"
                        : "text-red-600"
                  }`}
                >
                  {row.forecast === null || row.target === null
                    ? "Meta orçamentária sem comparação"
                    : `Vs. meta orçamentária: ${signedGap("", row.forecast - row.target)}`}
                </small>
                <small
                  className={`mt-1 block text-xs leading-5 ${
                    gap === null ? "text-slate-500" : gap >= 0 ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {gap === null ? "Sem comparação" : `Vs. equilíbrio: ${signedGap("", gap)}`}
                </small>
              </article>
            );
          })
        ) : (
          <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Meta de equilíbrio
            </span>
            <strong className="mt-1 block text-lg font-semibold text-slate-900">
              Sem meses futuros
            </strong>
            <small className="mt-1 block text-xs leading-5 text-slate-500">
              Dezembro é o último mês do planejamento.
            </small>
          </article>
        )}
      </div>

      <div className="mt-4">
        <ChartCanvas {...chart} />
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {insights.map((insight) => (
          <div
            key={insight.title}
            className={`rounded-xl border p-4 ${INSIGHT_CLASSES[insight.level]}`}
          >
            <strong className="block text-sm font-semibold">{insight.title}</strong>
            <span className="mt-1 block text-sm leading-6">{insight.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
