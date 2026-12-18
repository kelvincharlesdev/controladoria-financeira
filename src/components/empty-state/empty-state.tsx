import type { ReactNode } from "react";

export interface EmptyStateProps {
  action: ReactNode;
}

export function EmptyState({ action }: EmptyStateProps) {
  return (
    <section
      aria-labelledby="empty-state-title"
      className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center"
    >
      <h1 id="empty-state-title" className="text-xl font-semibold tracking-tight text-slate-900">
        Nenhuma base importada
      </h1>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
        Importe as planilhas de fechamento para visualizar os indicadores financeiros. Os dados
        ficam salvos apenas neste navegador.
      </p>
      <div className="mt-6 flex justify-center">{action}</div>
    </section>
  );
}
