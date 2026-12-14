export interface DebtInstitutionExposureRow {
  name: string;
  total: string;
  lastMonth: string;
}

export interface DebtInstitutionExposureProps {
  rows: readonly DebtInstitutionExposureRow[];
}

export function DebtInstitutionExposure({ rows }: DebtInstitutionExposureProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Exposição por instituição</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Exposição projetada por instituição financeira</caption>
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Instituição / contrato
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Total projetado
              </th>
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Último vencimento
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-b border-slate-100 last:border-b-0">
                <th scope="row" className="px-3 py-2 text-left font-medium text-slate-700">
                  {row.name}
                </th>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.total}</td>
                <td className="px-3 py-2 text-left tabular-nums text-slate-700">
                  {row.lastMonth}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
