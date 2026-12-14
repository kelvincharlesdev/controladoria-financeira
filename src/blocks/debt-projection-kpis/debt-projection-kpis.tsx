export interface DebtProjectionKpi {
  label: string;
  value: string;
  detail: string;
}

export interface DebtProjectionKpisProps {
  kpis: readonly DebtProjectionKpi[];
}

export function DebtProjectionKpis({ kpis }: DebtProjectionKpisProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {kpis.map((card) => (
        <article
          key={card.label}
          className="rounded-2xl border border-slate-200 border-t-4 bg-white p-5 shadow-sm"
          style={{ borderTopColor: "#315fb5" }}
        >
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            {card.label}
          </span>
          <span className="mt-2 block break-words text-2xl font-semibold tracking-tight text-slate-900">
            {card.value}
          </span>
          <span className="mt-1 block text-xs leading-5 text-slate-500">{card.detail}</span>
        </article>
      ))}
    </div>
  );
}
