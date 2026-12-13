export type IndicatorKpiTone = "blue" | "indigo" | "green" | "yellow" | "red";

export interface IndicatorKpiCard {
  id: string;
  label: string;
  value: string;
  note: string;
  tone: IndicatorKpiTone;
}

export interface IndicatorKpisProps {
  kpis: readonly IndicatorKpiCard[];
}

const ACCENTS: Record<IndicatorKpiTone, string> = {
  blue: "#2878bd",
  indigo: "#3559a8",
  green: "#16856b",
  yellow: "#ffff8d",
  red: "#ff1744",
};

export function IndicatorKpis({ kpis }: IndicatorKpisProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Liquidez e solvência</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Indicadores provenientes da aba Indicadores, preservando a leitura semanal e o fechamento
        mensal.
      </p>
      {kpis.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Sem indicadores disponíveis.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map((card) => (
            <article
              key={card.id}
              className="min-w-0 rounded-2xl border border-slate-200 border-t-4 bg-white p-4 shadow-sm"
              style={{ borderTopColor: ACCENTS[card.tone] }}
            >
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {card.label}
              </span>
              <span className="mt-2 block break-words text-2xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </span>
              <span className="mt-1 block whitespace-pre-line break-words text-xs leading-5 text-slate-500">
                {card.note}
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
