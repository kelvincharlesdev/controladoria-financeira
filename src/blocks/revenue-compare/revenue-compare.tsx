import { ChartCanvas } from "@/components/chart-canvas";
import { formatCurrency, formatCurrencyDetailed, formatPercent } from "@/core/format";

import { revenueExpenseComparisonChart } from "./chart-models";

export type RevenueCompareLevel = "good" | "warning" | "critical";
export type RevenueCompareTone = "positive" | "negative" | "neutral";

export interface RevenueCompareRow {
  month: string;
  revenue: number;
  hasRevenue: boolean;
  expense: number;
  previousMonth: string | null;
  revenueGrowth: number | null;
  expenseGrowth: number | null;
  ratio: number | null;
  operationalEfficiency: number | null;
}

export interface RevenueCompareHighlightData {
  latestResult: number | null;
  latestComparableMonth: string | null;
  topCategory: { category: string; total: number } | null;
  categoryConcentration: number | null;
  expenseEvolution: number | null;
  expenseEvolutionMonth: string | null;
  expenseEvolutionPreviousMonth: string | null;
  latestEfficiency: number | null;
  previousComparableMonth: string | null;
  previousEfficiency: number | null;
  efficiencyDeltaPp: number | null;
}

export type RevenueCompareInsightKind = "accumulated" | "latest" | "lowest" | "target" | "pending";

export interface RevenueCompareInsightData {
  kind: RevenueCompareInsightKind;
  level: RevenueCompareLevel;
  month?: string;
  revenue?: number;
  expense?: number;
  efficiency?: number;
  accumulatedEfficiency?: number;
  comparison?: number;
  targetGap?: number;
  pendingMonths?: readonly string[];
}

export interface RevenueComparePillData {
  level: RevenueCompareLevel;
  label: string;
}

export interface RevenueCompareHighlightCard {
  label: string;
  value: string;
  note: string;
  tone: RevenueCompareTone;
}

export interface RevenueCompareProps {
  rows: readonly RevenueCompareRow[];
  labels: readonly string[];
  highlights: RevenueCompareHighlightData;
  pill: RevenueComparePillData;
  insights: readonly RevenueCompareInsightData[];
}

const INSIGHT_CLASSES: Record<RevenueCompareLevel, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  critical: "border-red-200 bg-red-50 text-red-950",
};

const PILL_CLASSES: Record<RevenueCompareLevel, string> = {
  good: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  critical: "bg-red-100 text-red-800",
};

const TONE_TEXT: Record<RevenueCompareTone, string> = {
  positive: "text-emerald-700",
  negative: "text-red-600",
  neutral: "text-slate-900",
};

function findLabel(
  rows: readonly RevenueCompareRow[],
  labels: readonly string[],
  month: string | null,
): string {
  if (!month) return "";
  const index = rows.findIndex((row) => row.month === month);

  return labels[index] ?? month;
}

export function buildRevenueCompareHighlightCards(
  rows: readonly RevenueCompareRow[],
  labels: readonly string[],
  highlights: RevenueCompareHighlightData,
): RevenueCompareHighlightCard[] {
  const latestLabel = findLabel(rows, labels, highlights.latestComparableMonth);
  const latestResult = highlights.latestResult;
  const previousComparableMonth = highlights.previousComparableMonth;
  const evolution = highlights.expenseEvolution;

  return [
    {
      label: "Resultado do último mês",
      value: latestResult === null ? "Aguardando" : formatCurrency(latestResult),
      note: highlights.latestComparableMonth
        ? `${latestLabel} · ${
            latestResult !== null && latestResult >= 0
              ? "faturamento acima das despesas"
              : "despesas acima do faturamento"
          }`
        : "Sem mês comparável",
      tone: latestResult === null ? "neutral" : latestResult >= 0 ? "positive" : "negative",
    },
    {
      label: "Maior concentração de despesa",
      value:
        highlights.categoryConcentration === null
          ? "—"
          : formatPercent(highlights.categoryConcentration),
      note: highlights.topCategory
        ? `${highlights.topCategory.category} · ${formatCurrency(highlights.topCategory.total)}`
        : "Sem despesas no período",
      tone:
        highlights.categoryConcentration === null
          ? "neutral"
          : highlights.categoryConcentration > 0.3
            ? "negative"
            : highlights.categoryConcentration > 0.2
              ? "neutral"
              : "positive",
    },
    {
      label: "Evolução das despesas",
      value:
        evolution === null
          ? "Sem base anterior"
          : `${evolution <= 0 ? "Redução" : "Alta"} de ${formatPercent(Math.abs(evolution))}`,
      note: highlights.expenseEvolutionPreviousMonth
        ? `${highlights.expenseEvolutionMonth ?? ""} vs. ${highlights.expenseEvolutionPreviousMonth}`
        : "Sem mês anterior comparável",
      tone: evolution === null ? "neutral" : evolution <= 0 ? "positive" : "negative",
    },
    {
      label: "Eficiência · evolução",
      value:
        highlights.latestEfficiency === null
          ? "Aguardando"
          : formatPercent(highlights.latestEfficiency),
      note: highlights.latestComparableMonth
        ? highlights.efficiencyDeltaPp === null
          ? `${highlights.latestComparableMonth} · sem mês anterior comparável`
          : `${highlights.efficiencyDeltaPp >= 0 ? "Melhora" : "Piora"} de ${Math.abs(
              highlights.efficiencyDeltaPp,
            )
              .toFixed(1)
              .replace(".", ",")} p.p. vs. ${previousComparableMonth ?? ""}`
        : "Depende do faturamento informado",
      tone:
        highlights.latestEfficiency === null
          ? "neutral"
          : highlights.latestEfficiency < 0
            ? "negative"
            : highlights.efficiencyDeltaPp !== null && highlights.efficiencyDeltaPp < 0
              ? "neutral"
              : "positive",
    },
  ];
}

export function buildRevenueCompareInsightContent(item: RevenueCompareInsightData): {
  title: string;
  text: string;
} {
  switch (item.kind) {
    case "accumulated": {
      const efficiency = item.accumulatedEfficiency ?? 0;

      return {
        title: `Eficiência acumulada de ${formatPercent(efficiency)}`,
        text:
          efficiency >= 0
            ? `No período selecionado, ${formatPercent(efficiency)} do faturamento informado permaneceu após todas as despesas já realizadas.`
            : `Nos meses comparáveis, as despesas superaram o faturamento em ${formatCurrency(
                Math.abs(item.comparison ?? 0),
              )}.`,
      };
    }
    case "latest":
      return {
        title: `${item.month ?? ""}: ${
          item.level === "good" ? "resultado mensal positivo" : "resultado mensal negativo"
        }`,
        text: `${formatCurrency(item.revenue ?? 0)} de faturamento frente a ${formatCurrency(
          item.expense ?? 0,
        )} de despesas, com eficiência de ${formatPercent(item.efficiency ?? 0)}.`,
      };
    case "lowest":
      return {
        title: `${item.month ?? ""} teve a menor eficiência do período`,
        text: `A eficiência operacional gerencial foi de ${formatPercent(
          item.efficiency ?? 0,
        )}, considerando faturamento menos despesas sobre o faturamento.`,
      };
    case "target":
      return {
        title:
          item.level === "good"
            ? "Faturamento acumulado acima da meta"
            : "Faturamento acumulado abaixo da meta",
        text: `Nos meses comparáveis, a diferença acumulada entre faturamento e meta é de ${formatCurrency(
          Math.abs(item.targetGap ?? 0),
        )}.`,
      };
    case "pending":
      return {
        title: `Faturamento ainda não informado para ${(item.pendingMonths ?? []).join(", ")}`,
        text: "As despesas desses meses permanecem visíveis. Resultado e eficiência entram automaticamente na comparação somente quando o faturamento do respectivo mês for importado.",
      };
  }
}

function toneClass(value: number | null, positiveWhenAbove = true): string {
  if (value === null) return "text-slate-500";
  const positive = positiveWhenAbove ? value >= 0 : value <= 0;

  return positive ? "text-emerald-700" : "text-red-600";
}

export function RevenueCompare({ rows, labels, highlights, pill, insights }: RevenueCompareProps) {
  const chart = revenueExpenseComparisonChart({
    labels: rows.map((row) => row.month),
    revenue: rows.map((row) => (row.hasRevenue ? row.revenue : null)),
    expense: rows.map((row) => row.expense),
    efficiency: rows.map((row) => row.operationalEfficiency),
  });
  const cards = buildRevenueCompareHighlightCards(rows, labels, highlights);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Faturamento X Despesas</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Resumo executivo do acumulado e leitura mensal de resultado, concentração das despesas,
            evolução e eficiência operacional.
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Eficiência = (Faturamento − Despesas) ÷ Faturamento. É um índice gerencial desta
            análise, não margem líquida contábil.
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            <strong>Régua da despesa:</strong> soma das categorias da aba Soma por categoria,
            excluindo Empréstimos Bancários Rotativo, Pagamento de Empréstimos e Estorno de
            Antecipação de Títulos. Juros, tarifas, IOF e demais custos financeiros efetivos
            permanecem.
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${PILL_CLASSES[pill.level]}`}
        >
          {pill.label}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <article key={card.label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              {card.label}
            </span>
            <strong className={`mt-1 block text-lg font-semibold ${TONE_TEXT[card.tone]}`}>
              {card.value}
            </strong>
            <small className="mt-1 block text-xs leading-5 text-slate-500">{card.note}</small>
          </article>
        ))}
      </div>

      <div className="mt-5">
        <ChartCanvas {...chart} />
      </div>

      {insights.length ? (
        <div className="mt-5 flex flex-col gap-3">
          {insights.map((item) => {
            const content = buildRevenueCompareInsightContent(item);

            return (
              <div
                key={item.kind}
                className={`rounded-xl border p-4 ${INSIGHT_CLASSES[item.level]}`}
              >
                <strong className="block text-sm font-semibold">{content.title}</strong>
                <span className="mt-1 block text-sm leading-6">{content.text}</span>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Faturamento versus despesas por mês</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Mês
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Faturamento
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Despesas
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Despesas sobre faturamento
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Faturamento vs mês anterior
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Despesas vs mês anterior
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                Eficiência operacional
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row, index) => {
                const waiting = !row.hasRevenue;

                return (
                  <tr key={row.month} className="border-b border-slate-100 last:border-b-0">
                    <td className="py-2 pr-3">
                      <strong className="font-semibold text-slate-900">{labels[index]}</strong>
                    </td>
                    <td
                      className={`py-2 pr-3 text-right ${waiting ? "text-slate-500" : "text-slate-700"}`}
                    >
                      {waiting ? "Aguardando" : formatCurrencyDetailed(row.revenue)}
                    </td>
                    <td className="py-2 pr-3 text-right text-slate-700">
                      {formatCurrencyDetailed(row.expense)}
                    </td>
                    <td className="py-2 pr-3 text-right text-slate-700">
                      {row.ratio === null ? "—" : formatPercent(row.ratio)}
                    </td>
                    <td className={`py-2 pr-3 text-right ${toneClass(row.revenueGrowth)}`}>
                      {row.revenueGrowth === null
                        ? waiting
                          ? "Aguardando faturamento"
                          : "—"
                        : formatPercent(row.revenueGrowth)}
                    </td>
                    <td
                      className={`py-2 pr-3 text-right ${
                        waiting ? "text-slate-500" : toneClass(row.expenseGrowth, false)
                      }`}
                    >
                      {waiting
                        ? "Aguardando faturamento"
                        : row.expenseGrowth === null
                          ? "—"
                          : formatPercent(row.expenseGrowth)}
                    </td>
                    <td className={`py-2 text-right ${toneClass(row.operationalEfficiency)}`}>
                      {row.operationalEfficiency === null
                        ? waiting
                          ? "Aguardando faturamento"
                          : "—"
                        : formatPercent(row.operationalEfficiency)}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="py-4 text-center text-sm text-slate-500">
                  Não há dados no período selecionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
