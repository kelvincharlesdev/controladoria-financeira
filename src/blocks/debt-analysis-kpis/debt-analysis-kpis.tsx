export type DebtKpiTone = "blue" | "indigo" | "green" | "yellow" | "red";

export interface DebtKpiCard {
  label: string;
  value: string;
  note: string;
  tone: DebtKpiTone;
}

export interface DebtAnalysisKpisProps {
  kpis: readonly DebtKpiCard[];
}

const ACCENTS: Record<DebtKpiTone, string> = {
  blue: "#315fb5",
  indigo: "#3559a8",
  green: "#16856b",
  yellow: "#d7a928",
  red: "#d94b4b",
};

export function DebtAnalysisKpis({ kpis }: DebtAnalysisKpisProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((card) => (
        <article
          key={card.label}
          className="rounded-2xl border border-slate-200 border-t-4 bg-white p-5 shadow-sm"
          style={{ borderTopColor: ACCENTS[card.tone] }}
        >
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            {card.label}
          </span>
          <span className="mt-2 block break-words text-2xl font-semibold tracking-tight text-slate-900">
            {card.value}
          </span>
          <span className="mt-1 block text-xs leading-5 text-slate-500">{card.note}</span>
        </article>
      ))}
    </div>
  );
}
