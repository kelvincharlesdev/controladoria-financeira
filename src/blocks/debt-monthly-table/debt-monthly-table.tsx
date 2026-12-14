export type DebtCellTone = "green" | "yellow" | "red";

export interface DebtMonthlyRow {
  month: string;
  revenue: string;
  debtService: string;
  pressure: string;
  pressureTone: DebtCellTone | null;
  generation: string;
  coverage: string;
  coverageTone: DebtCellTone | null;
}

export interface DebtMonthlyTableProps {
  rows: readonly DebtMonthlyRow[];
}

const CELL_COLORS: Record<DebtCellTone, string> = {
  green: "#16856b",
  yellow: "#9a6b00",
  red: "#b42318",
};

function cellStyle(tone: DebtCellTone | null): { color?: string; fontWeight?: number } {
  if (!tone) return {};

  return { color: CELL_COLORS[tone], fontWeight: 800 };
}

export function DebtMonthlyTable({ rows }: DebtMonthlyTableProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Evolução mensal · conforme a base</h2>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
        Inclui meses parciais quando há faturamento ou pagamentos de dívida registrados.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Evolução mensal da dívida conforme a base importada</caption>
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Mês
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Faturamento
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Serviço da dívida
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Pressão
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Geração antes da dívida*
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Cobertura estimada
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.month} className="border-b border-slate-100 last:border-b-0">
                <th scope="row" className="px-3 py-2 text-left font-medium text-slate-700">
                  {row.month}
                </th>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                  {row.revenue}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                  {row.debtService}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums"
                  style={cellStyle(row.pressureTone)}
                >
                  {row.pressure}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                  {row.generation}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums"
                  style={cellStyle(row.coverageTone)}
                >
                  {row.coverage}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-6 text-slate-500">
        *Geração gerencial estimada a partir do faturamento e das despesas classificadas na base;
        não substitui fluxo de caixa projetado nem análise de capital de giro.
      </p>
    </section>
  );
}
