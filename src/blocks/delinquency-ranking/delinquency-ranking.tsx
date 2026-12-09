import { formatCurrencyDetailed, formatPercent } from "@/core/format";

export type DelinquencyRiskKey = "good" | "warning" | "critical";

export interface DelinquencyRankingItem {
  name: string;
  deposited: number;
  returned: number;
  rate: number;
  risk: { key: DelinquencyRiskKey; label: string };
}

export interface DelinquencyRankingProps {
  ranking: readonly DelinquencyRankingItem[];
}

const PILL_CLASSES: Record<DelinquencyRiskKey, string> = {
  good: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  critical: "bg-red-100 text-red-800",
};

export function DelinquencyRanking({ ranking }: DelinquencyRankingProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Ranking de risco</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Taxa ponderada considerando o total depositado.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Ranking de risco</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Credor
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Depositado
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Devolvido
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Taxa
              </th>
              <th scope="col" className="py-2 font-semibold">
                Risco
              </th>
            </tr>
          </thead>
          <tbody>
            {ranking.length ? (
              ranking.map((item) => (
                <tr key={item.name} className="border-b border-slate-100 last:border-b-0">
                  <td className="py-2 pr-3">
                    <strong className="font-semibold text-slate-900">{item.name}</strong>
                  </td>
                  <td className="py-2 pr-3 text-right text-slate-700">
                    {formatCurrencyDetailed(item.deposited)}
                  </td>
                  <td className="py-2 pr-3 text-right text-slate-700">
                    {formatCurrencyDetailed(item.returned)}
                  </td>
                  <td
                    className={`py-2 pr-3 text-right font-semibold ${
                      item.risk.key === "critical" ? "text-red-600" : "text-slate-700"
                    }`}
                  >
                    {formatPercent(item.rate)}
                  </td>
                  <td className="py-2">
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${PILL_CLASSES[item.risk.key]}`}
                    >
                      {item.risk.label}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-4 text-center text-sm text-slate-500">
                  Nenhum credor encontrado para os filtros aplicados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
