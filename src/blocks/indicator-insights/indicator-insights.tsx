export type IndicatorInsightLevel = "good" | "warning" | "critical";

export interface IndicatorInsightItem {
  level: IndicatorInsightLevel;
  title: string;
  text: string;
}

export interface IndicatorInsightsProps {
  insights: readonly IndicatorInsightItem[];
}

const INSIGHT_CLASSES: Record<IndicatorInsightLevel, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  critical: "border-red-200 bg-red-50 text-red-950",
};

export function IndicatorInsights({ insights }: IndicatorInsightsProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Análise gerencial</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Principais movimentos que merecem leitura no período.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {insights.map((insight, index) => (
          <div
            key={`${insight.title}-${index}`}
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
