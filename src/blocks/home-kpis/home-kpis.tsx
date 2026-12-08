import { formatCurrency, formatPercent } from "@/core/format";

export interface HomeKpiTotals {
  revenueTotal: number;
  expenseTotal: number;
  result: number;
  margin: number | null;
  hasRevenue: boolean;
}

export interface HomeKpisProps {
  totals: HomeKpiTotals;
  monthCount: number;
}

interface HomeKpiCard {
  label: string;
  value: string;
  note: string;
}

export function buildHomeKpiCards(totals: HomeKpiTotals, monthCount: number): HomeKpiCard[] {
  const resultNote = totals.hasRevenue
    ? totals.result >= 0
      ? "Faturamento acima das despesas"
      : "Despesas acima do faturamento"
    : "Sem faturamento comparável";

  return [
    {
      label: "Receita Líquida",
      value: totals.hasRevenue ? formatCurrency(totals.revenueTotal) : "Aguardando",
      note: `${monthCount} mês(es) selecionado(s)`,
    },
    {
      label: "Despesas Totais",
      value: formatCurrency(totals.expenseTotal),
      note: "Despesas realizadas no período",
    },
    {
      label: "Resultado Operacional",
      value: totals.hasRevenue ? formatCurrency(totals.result) : "Aguardando",
      note: resultNote,
    },
    {
      label: "Margem Operacional",
      value: totals.margin === null ? "—" : formatPercent(totals.margin),
      note: "Resultado operacional ÷ receita líquida",
    },
  ];
}

export function HomeKpis({ totals, monthCount }: HomeKpisProps) {
  const cards = buildHomeKpiCards(totals, monthCount);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.label}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {card.label}
          </div>
          <div className="mt-2 break-words text-2xl font-semibold tracking-tight text-slate-900">
            {card.value}
          </div>
          <div className="mt-1 text-xs leading-5 text-slate-500">{card.note}</div>
        </article>
      ))}
    </div>
  );
}
