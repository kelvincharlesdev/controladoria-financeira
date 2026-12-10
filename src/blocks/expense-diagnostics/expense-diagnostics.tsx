import { formatPercent } from "@/core/format";

export type ExpenseDiagnosticLevel = "good" | "warning" | "critical";
export type ExpenseDiagnosticKind = "latest-change" | "trend" | "concentration" | "volatility";

export interface ExpenseDiagnosticItem {
  kind: ExpenseDiagnosticKind;
  level: ExpenseDiagnosticLevel;
  change?: number;
  partial?: boolean;
  trend?: number;
  categories?: readonly string[];
  share?: number;
  volatilityCategory?: string;
  volatilityRatio?: number;
}

const INSIGHT_CLASSES: Record<ExpenseDiagnosticLevel, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  critical: "border-red-200 bg-red-50 text-red-950",
};

export function buildExpenseDiagnosticContent(item: ExpenseDiagnosticItem): {
  title: string;
  text: string;
} {
  switch (item.kind) {
    case "latest-change":
      return {
        title:
          (item.change ?? 0) > 0
            ? "Último mês pressionou o fechamento"
            : "Último mês apresentou alívio",
        text: `A variação mensal foi de ${formatPercent(item.change ?? 0)}${
          item.partial ? " (mês em andamento; leitura parcial)" : ""
        }.`,
      };
    case "trend":
      return {
        title:
          (item.trend ?? 0) > 0.05
            ? "Tendência de alta no período"
            : "Tendência geral sem aceleração relevante",
        text: `A comparação entre a primeira e a segunda metade do período indica ${formatPercent(
          item.trend ?? 0,
        )} de variação.`,
      };
    case "concentration":
      return {
        title: "Concentração das três maiores categorias",
        text: `${(item.categories ?? []).join(", ")} representam ${formatPercent(
          item.share ?? 0,
        )} das despesas selecionadas.`,
      };
    case "volatility":
      return {
        title: `${item.volatilityCategory ?? ""} apresenta volatilidade`,
        text: `O maior mês ficou ${formatPercent(
          item.volatilityRatio ?? 0,
        )} acima da média da categoria.`,
      };
  }
}

export function ExpenseDiagnostics({ insights }: { insights: readonly ExpenseDiagnosticItem[] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Diagnóstico de custos</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Tendências, picos e oportunidades de revisão.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {insights.map((item) => {
          const content = buildExpenseDiagnosticContent(item);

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
