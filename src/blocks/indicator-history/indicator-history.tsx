export type IndicatorHistoryMode = "weekly" | "monthly";

export interface IndicatorHistoryRow {
  label: string;
  values: readonly string[];
}

export interface IndicatorHistoryTable {
  rows: readonly IndicatorHistoryRow[];
  emptyLabel: string;
}

export interface IndicatorHistoryProps {
  mode: IndicatorHistoryMode;
  columns: readonly { id: string; label: string }[];
  weekly: IndicatorHistoryTable;
  monthly: IndicatorHistoryTable;
  onModeChange: (mode: IndicatorHistoryMode) => void;
}

const modeClassName = (active: boolean) =>
  active
    ? "rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-bold text-white"
    : "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-600";

export function IndicatorHistory({
  mode,
  columns,
  weekly,
  monthly,
  onModeChange,
}: IndicatorHistoryProps) {
  const table = mode === "weekly" ? weekly : monthly;
  const firstHeader = mode === "weekly" ? "Semana" : "Mês";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Histórico dos indicadores</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Alterne entre as medições semanais e os fechamentos mensais sem duplicar informações na
        tela.
      </p>
      <div className="mt-4 flex gap-2" role="group" aria-label="Modo do histórico">
        <button
          type="button"
          aria-pressed={mode === "weekly"}
          className={modeClassName(mode === "weekly")}
          onClick={() => onModeChange("weekly")}
        >
          Semanal
        </button>
        <button
          type="button"
          aria-pressed={mode === "monthly"}
          className={modeClassName(mode === "monthly")}
          onClick={() => onModeChange("monthly")}
        >
          Mensal
        </button>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Histórico dos indicadores por período</caption>
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                {firstHeader}
              </th>
              {columns.map((column) => (
                <th key={column.id} scope="col" className="px-3 py-2 text-right font-semibold">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.length ? (
              table.rows.map((row, rowIndex) => (
                <tr
                  key={`${row.label}-${rowIndex}`}
                  className="border-b border-slate-100 last:border-b-0"
                >
                  <th scope="row" className="px-3 py-2 text-left font-medium text-slate-700">
                    {mode === "monthly" ? <strong>{row.label}</strong> : row.label}
                  </th>
                  {row.values.map((value, valueIndex) => (
                    <td
                      key={columns[valueIndex]?.id ?? valueIndex}
                      className="px-3 py-2 text-right tabular-nums text-slate-700"
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-3 py-6 text-center text-sm text-slate-500"
                >
                  {table.emptyLabel}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
