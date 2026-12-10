import { formatCurrencyDetailed, formatPercent } from "@/core/format";

export interface RevenueChannelRowData {
  channel: string;
  revenue: number;
  share: number;
  target: number | null;
  difference: number | null;
  attainment: number | null;
}

export interface RevenueChannelsProps {
  channels: readonly RevenueChannelRowData[];
  hasTargets: boolean;
}

export function RevenueChannels({ channels, hasTargets }: RevenueChannelsProps) {
  const columns = hasTargets ? 6 : 3;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Desempenho dos canais</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Leitura acumulada do período selecionado.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Desempenho dos canais de venda</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Canal
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Faturamento
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Participação
              </th>
              {hasTargets ? (
                <>
                  <th scope="col" className="py-2 pr-3 text-right font-semibold">
                    Meta
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-semibold">
                    Atingimento
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Diferença
                  </th>
                </>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {channels.length ? (
              channels.map((channel) => (
                <tr key={channel.channel} className="border-b border-slate-100 last:border-b-0">
                  <td className="py-2 pr-3">
                    <span className="whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {channel.channel}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right text-slate-700">
                    {formatCurrencyDetailed(channel.revenue)}
                  </td>
                  <td className="py-2 pr-3 text-right text-slate-700">
                    {formatPercent(channel.share)}
                  </td>
                  {hasTargets ? (
                    <>
                      <td className="py-2 pr-3 text-right text-slate-700">
                        {channel.target === null ? "—" : formatCurrencyDetailed(channel.target)}
                      </td>
                      <td
                        className={`py-2 pr-3 text-right ${
                          channel.attainment === null
                            ? "text-slate-500"
                            : channel.attainment >= 1
                              ? "text-emerald-700"
                              : "text-red-600"
                        }`}
                      >
                        {channel.attainment === null ? "—" : formatPercent(channel.attainment)}
                      </td>
                      <td
                        className={`py-2 text-right ${
                          channel.difference === null
                            ? "text-slate-500"
                            : channel.difference >= 0
                              ? "text-emerald-700"
                              : "text-red-600"
                        }`}
                      >
                        {channel.difference === null
                          ? "—"
                          : formatCurrencyDetailed(channel.difference)}
                      </td>
                    </>
                  ) : null}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns} className="py-4 text-center text-sm text-slate-500">
                  Faturamento por canal ainda não informado para o período selecionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
