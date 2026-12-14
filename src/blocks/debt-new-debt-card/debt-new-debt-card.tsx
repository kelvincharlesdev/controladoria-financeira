export interface DebtNewDebtCardProps {
  allowed: boolean;
  headline: string;
  copy: string;
}

export function DebtNewDebtCard({ allowed, headline, copy }: DebtNewDebtCardProps) {
  return (
    <article
      className="rounded-2xl border border-slate-200 border-t-4 bg-white p-6 shadow-sm"
      style={{ borderTopColor: "#315fb5" }}
    >
      <h2 className="text-lg font-semibold text-slate-900">
        Podemos pegar mais empréstimos?
      </h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">Decisão com proteção de caixa</p>
      <p
        className="mt-3 text-xl font-bold"
        style={{ color: allowed ? "#16856b" : "#b42318" }}
      >
        {headline}
      </p>
      <p className="mt-2 text-sm leading-6 text-slate-700">{copy}</p>
      <div className="mt-3 rounded-xl bg-sky-50 p-3 text-xs leading-6 text-slate-700">
        <strong>Condição para contratar</strong>
        <br />
        Simular a nova parcela com todas as dívidas existentes e confirmar retorno econômico e
        caixa suficiente para folha, impostos, fornecedores e capital de giro.
      </div>
    </article>
  );
}
