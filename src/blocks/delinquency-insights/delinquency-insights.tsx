import { formatCurrency, formatPercent } from "@/core/format";

export type DelinquencyInsightLevel = "good" | "warning" | "critical";
export type DelinquencyInsightKind =
  | "highest-month"
  | "highest-impact"
  | "concentration"
  | "consolidated";

export interface DelinquencyInsightItem {
  kind: DelinquencyInsightKind;
  level: DelinquencyInsightLevel;
  month?: string;
  rate?: number;
  returned?: number;
  creditor?: string;
  creditors?: readonly string[];
  totalRate: number;
}

export interface DelinquencyInsightsProps {
  insights: readonly DelinquencyInsightItem[];
}

const INSIGHT_CLASSES: Record<DelinquencyInsightLevel, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  critical: "border-red-200 bg-red-50 text-red-950",
};

export function buildDelinquencyInsightContent(item: DelinquencyInsightItem): {
  title: string;
  text: string;
} {
  switch (item.kind) {
    case "highest-month":
      return {
        title: `${item.month ?? ""} concentrou o maior risco`,
        text: `A taxa mensal chegou a ${formatPercent(item.rate ?? 0)}, com ${formatCurrency(item.returned ?? 0)} devolvidos.`,
      };
    case "highest-impact":
      return {
        title: `${item.creditor ?? ""} lidera o impacto financeiro`,
        text: `${formatCurrency(item.returned ?? 0)} devolvidos no período, equivalentes a ${formatPercent(item.rate ?? 0)} do seu volume.`,
      };
    case "concentration":
      return {
        title: "Concentração em credores críticos",
        text: `${(item.creditors ?? []).join(" e ")} apresentam taxa ponderada superior a 5%.`,
      };
    case "consolidated":
      return {
        title:
          item.level === "critical"
            ? "Risco consolidado acima do desejável"
            : "Risco consolidado controlado",
        text: `A taxa acumulada é de ${formatPercent(item.totalRate)}. A análise deve priorizar valor devolvido e reincidência, não apenas percentual.`,
      };
  }
}

export function DelinquencyInsights({ insights }: DelinquencyInsightsProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Leitura gerencial</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Ocorrências que exigem atenção da cobrança.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {insights.map((item, index) => {
          const content = buildDelinquencyInsightContent(item);

          return (
            <article
              key={`${item.kind}-${index}`}
              className={`rounded-xl border border-l-4 px-4 py-3 ${INSIGHT_CLASSES[item.level]}`}
            >
              <strong className="block text-sm font-semibold">{content.title}</strong>
              <span className="mt-1 block text-sm leading-6">{content.text}</span>
            </article>
          );
        })}
      </div>
    </section>
  );
}
