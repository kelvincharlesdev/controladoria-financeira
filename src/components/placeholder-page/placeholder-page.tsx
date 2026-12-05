export interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        Controladoria Financeira
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
        <p className="text-sm font-semibold text-slate-700">
          Análise em migração
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Esta tela será implementada em uma próxima mudança do roadmap. Nenhum indicador é
          exibido enquanto os cálculos não forem migrados.
        </p>
      </div>
    </section>
  );
}
