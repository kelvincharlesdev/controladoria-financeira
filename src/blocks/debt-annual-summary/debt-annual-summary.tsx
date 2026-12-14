export interface DebtAnnualSummaryRow {
  year: string;
  total: string;
  average: string;
  peak: string;
}

export interface DebtAnnualSummaryProps {
  rows: readonly DebtAnnualSummaryRow[];
}

export function DebtAnnualSummary({ rows }: DebtAnnualSummaryProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Resumo anual</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Resumo anual das parcelas projetadas</caption>
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Ano
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Total de parcelas
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Média mensal
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Maior parcela mensal
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.year} className="border-b border-slate-100 last:border-b-0">
                <th scope="row" className="px-3 py-2 text-left font-medium text-slate-700">
                  {row.year}
                </th>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.total}</td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                  {row.average}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.peak}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
