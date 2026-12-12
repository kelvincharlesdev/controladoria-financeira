export type BudgetKpiTone = "navy" | "blue" | "green" | "red" | "yellow";

export interface BudgetKpiCard {
  label: string;
  value: string;
  note: string;
  tone: BudgetKpiTone;
}

export interface BudgetKpisProps {
  kpis: readonly BudgetKpiCard[];
}

const ACCENTS: Record<BudgetKpiTone, string> = {
  navy: "#102a43",
  blue: "#2878bd",
  green: "#16856b",
  red: "#ff1744",
  yellow: "#ffff8d",
};

export function BudgetKpis({ kpis }: BudgetKpisProps) {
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
