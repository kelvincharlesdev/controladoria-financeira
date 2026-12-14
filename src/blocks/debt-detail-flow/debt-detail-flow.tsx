export interface DebtDetailFlowRow {
  month: string;
  values: readonly string[];
  total: string;
}

export interface DebtDetailFlowProps {
  institutions: readonly string[];
  rows: readonly DebtDetailFlowRow[];
}

export function DebtDetailFlow({ institutions, rows }: DebtDetailFlowProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Fluxo mensal detalhado</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Valores mensais por instituição, com total consolidado.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Fluxo mensal detalhado das parcelas por instituição</caption>
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="whitespace-nowrap px-3 py-2 text-left font-semibold">
                Mês
              </th>
              {institutions.map((institution) => (
                <th
                  key={institution}
                  scope="col"
                  className="whitespace-nowrap px-3 py-2 text-right font-semibold"
                >
                  {institution}
                </th>
              ))}
              <th scope="col" className="whitespace-nowrap px-3 py-2 text-right font-semibold">
                Total mensal
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.month} className="border-b border-slate-100 last:border-b-0">
                <th
                  scope="row"
                  className="whitespace-nowrap px-3 py-2 text-left font-medium text-slate-700"
                >
                  {row.month}
                </th>
                {row.values.map((value, index) => (
                  <td
                    key={`${row.month}-${institutions[index] ?? index}`}
                    className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-700"
                  >
                    {value}
                  </td>
                ))}
                <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums text-slate-900">
                  {row.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
