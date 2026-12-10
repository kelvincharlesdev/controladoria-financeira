import { formatCurrency, formatPercent } from "@/core/format";

export type RevenueExpensesKpiTone = "blue" | "teal" | "green" | "red" | "yellow";

export interface RevenueExpensesKpiData {
  comparableRevenue: number;
  expense: number;
  result: number;
  efficiency: number | null;
  pendingMonths: readonly string[];
  monthCount: number;
  revenueNote: string;
  expenseNote: string;
  partialSuffix?: string;
}

export interface RevenueExpensesKpiCard {
  label: string;
  value: string;
  note: string;
  tone: RevenueExpensesKpiTone;
}

const ACCENTS: Record<RevenueExpensesKpiTone, string> = {
  blue: "#2878bd",
  teal: "#0f8f9d",
  green: "#16856b",
  red: "#ff1744",
  yellow: "#ffff8d",
};

export function buildRevenueExpensesKpiCards(
  data: RevenueExpensesKpiData,
): RevenueExpensesKpiCard[] {
  const hasRevenue = data.comparableRevenue > 0;
  const suffix = data.partialSuffix ?? "";

  return [
    {
      label: "Faturamento acumulado",
      value: hasRevenue ? formatCurrency(data.comparableRevenue) : "Aguardando",
      note: data.revenueNote,
      tone: "blue",
    },
    {
      label: "Despesa realizada",
      value: formatCurrency(data.expense),
      note: data.expenseNote,
      tone: "teal",
    },
    {
      label: "Resultado operacional gerencial",
      value: hasRevenue ? formatCurrency(data.result) : "Aguardando",
      note:
        (hasRevenue
          ? `${
              data.result >= 0 ? "Faturamento acima das despesas" : "Despesas acima do faturamento"
            } considerando todas as despesas do período selecionado`
          : "Sem faturamento informado no intervalo; despesas permanecem visíveis") + suffix,
      tone: !hasRevenue ? "yellow" : data.result >= 0 ? "green" : "red",
    },
    {
      label: "Eficiência",
      value: data.efficiency === null ? "Aguardando" : formatPercent(data.efficiency),
      note:
        (data.efficiency === null
          ? "Será calculada quando houver faturamento"
          : "Percentual do faturamento que permanece após as despesas desta análise") + suffix,
      tone:
        data.efficiency === null
          ? "yellow"
          : data.efficiency >= 0.2
            ? "green"
            : data.efficiency >= 0
              ? "yellow"
              : "red",
    },
  ];
}

export function RevenueExpensesKpis({ data }: { data: RevenueExpensesKpiData }) {
  const cards = buildRevenueExpensesKpiCards(data);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.label}
          className="rounded-2xl border border-slate-200 border-t-4 bg-white p-5 shadow-sm"
          style={{ borderTopColor: ACCENTS[card.tone] }}
        >
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            {card.label}
          </span>
          <span className="mt-2 block break-words text-2xl font-semibold tracking-tight text-slate-900">
            {card.value}
          </span>
          <span className="mt-1 block text-xs leading-5 text-slate-500">{card.note}</span>
        </article>
      ))}
    </div>
  );
}
