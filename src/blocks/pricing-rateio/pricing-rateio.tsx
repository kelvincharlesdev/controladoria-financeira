import { formatCurrencyDetailed } from "@/core/format";
import type { PricingScenario } from "@/types";

export interface PricingRateioProps {
  title: string;
  subtitle: string;
  total: number;
  average: number;
  scenarios: readonly PricingScenario[];
  note: string;
}

export function PricingRateio({
  title,
  subtitle,
  total,
  average,
  scenarios,
  note,
}: PricingRateioProps) {
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">{subtitle}</p>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <article className="flex min-h-[116px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-4 text-center">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total no período
          </span>
          <strong className="text-xl font-semibold text-slate-900">
            {formatCurrencyDetailed(total)}
          </strong>
        </article>
        <article className="flex min-h-[116px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-4 text-center">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Média mensal
          </span>
          <strong className="text-xl font-semibold text-slate-900">
            {formatCurrencyDetailed(average)}
          </strong>
        </article>
      </div>

      <h3 className="mt-5 text-base font-semibold text-slate-900">Custo por peça — cenários</h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Custo por peça — cenários</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th scope="col" className="py-2 pr-4 font-semibold">
                Peças/mês
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                Custo por peça
              </th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map((scenario) => (
              <tr
                key={scenario.pieces}
                className={
                  scenario.highlighted ? "border-t-2 border-slate-300" : undefined
                }
              >
                <td className="py-2 pr-4 text-slate-700">
                  {scenario.pieces.toLocaleString("pt-BR")} peças/mês
                </td>
                <td className="py-2 text-right text-slate-900">
                  <strong>{formatCurrencyDetailed(scenario.costPerPiece)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{note}</p>
    </section>
  );
}
