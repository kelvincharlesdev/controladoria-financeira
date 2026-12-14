export function DebtTargetCard() {
  return (
    <article
      className="rounded-2xl border border-slate-200 border-t-4 bg-white p-6 shadow-sm"
      style={{ borderTopColor: "#d7a928" }}
    >
      <h2 className="text-lg font-semibold text-slate-900">Qual é a nossa meta?</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">Referências gerenciais iniciais</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-amber-50 p-4">
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pressão sobre empréstimos
          </span>
          <span className="mt-1 block text-2xl font-bold text-slate-900">≤ 5%</span>
          <span className="text-xs text-slate-500">do faturamento</span>
        </div>
        <div className="rounded-xl bg-sky-50 p-4">
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Cobertura da dívida
          </span>
          <span className="mt-1 block text-2xl font-bold text-slate-900">≥ 1,20x</span>
          <span className="text-xs text-slate-500">geração ÷ serviço da dívida</span>
        </div>
      </div>
      <p className="mt-4 text-xs leading-6 text-slate-500">
        São limites gerenciais preliminares para a Kímika, não uma regra universal de mercado. A
        cobertura precisa ser validada com fluxo de caixa e capital de giro.
      </p>
    </article>
  );
}
