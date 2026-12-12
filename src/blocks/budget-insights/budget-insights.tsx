import { formatCurrency, formatPercent } from "@/core/format";

export type BudgetInsightLevel = "good" | "warning" | "critical";
export type BudgetInsightKind = "accumulated" | "worst-pressure" | "latest-over" | "financial";

export interface BudgetInsightItem {
  kind: BudgetInsightKind;
  level: BudgetInsightLevel;
  execution?: number;
  totalActual?: number;
  totalBudget?: number;
  group?: string;
  deviation?: number;
  monthsOver?: number;
  monthCount?: number;
  drivers?: readonly string[];
  latestMonth?: string;
  latestActual?: number;
  latestBudget?: number;
  latestExecution?: number;
}

export interface BudgetInsightsProps {
  insights: readonly BudgetInsightItem[];
}

const INSIGHT_CLASSES: Record<BudgetInsightLevel, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  critical: "border-red-200 bg-red-50 text-red-950",
};

export function buildBudgetInsightContent(item: BudgetInsightItem): {
  title: string;
  text: string;
} {
  const totalActual = item.totalActual ?? 0;
  const totalBudget = item.totalBudget ?? 0;
  const executionText = (value: number | undefined) =>
    value !== undefined && Number.isFinite(value) ? formatPercent(value) : "—";

  switch (item.kind) {
    case "accumulated":
      return {
        title:
          (item.level ?? "good") === "good"
            ? "Acumulado dentro do orçamento gerencial"
            : "Acumulado acima do orçamento gerencial",
        text: `Execução consolidada de ${executionText(
          item.execution,
        )}, com ${formatCurrency(Math.abs(totalActual - totalBudget))} ${
          totalActual > totalBudget ? "acima" : "abaixo"
        } do orçamento gerencial comparável. A comissão possui orçamento próprio e é comparada normalmente ao realizado. Movimentações de financiamento/principal permanecem excluídas apenas do realizado gerencial quando não representam despesa.`,
      };
    case "worst-pressure":
      return {
        title: `Maior pressão: ${item.group ?? ""}`,
        text: `Desvio de ${formatCurrency(item.deviation ?? 0)} (${executionText(
          item.execution,
        )} de execução), acima do orçamento em ${item.monthsOver ?? 0} de ${
          item.monthCount ?? 0
        } meses. Principais componentes do realizado: ${
          (item.drivers ?? []).join(", ") || "sem detalhamento"
        }.`,
      };
    case "latest-over":
      return {
        title: `${item.latestMonth ?? ""}: atenção em ${item.group ?? ""}`,
        text: `No mês mais recente, ${formatCurrency(
          item.latestActual ?? 0,
        )} realizados contra ${formatCurrency(
          item.latestBudget ?? 0,
        )} orçados (${executionText(item.latestExecution)}).`,
      };
    case "financial":
      return {
        title: "Financeiro em base comparável",
        text: "Rotativo, pagamento/amortização de empréstimos e estorno de antecipação permanecem excluídos do realizado gerencial por não representarem despesa operacional. O orçamento do Grupo Omie é preservado exatamente como informado na planilha; juros, multas, tarifas, IOF e taxas financeiras continuam como despesa.",
      };
  }
}

export function BudgetInsights({ insights }: BudgetInsightsProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Análise dos desvios</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Principais riscos e economias do período.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {insights.map((item) => {
          const content = buildBudgetInsightContent(item);

          return (
            <div key={item.kind} className={`rounded-xl border p-4 ${INSIGHT_CLASSES[item.level]}`}>
              <strong className="block text-sm font-semibold">{content.title}</strong>
              <span className="mt-1 block text-sm leading-6">{content.text}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
