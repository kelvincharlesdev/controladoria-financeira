import { formatCurrency, formatPercent } from "@/core/format";
import type { Ref } from "react";

export type DelinquencyKpiRateLevel = "good" | "warning" | "critical";

export interface DelinquencyKpiData {
  deposited: number;
  returned: number;
  rate: number;
  rateLevel: DelinquencyKpiRateLevel;
  recurring: number;
  monthCount: number;
}

export interface DelinquencyKpisProps {
  data: DelinquencyKpiData;
  onOpenRecurring?: () => void;
  recurringTriggerRef?: Ref<HTMLButtonElement>;
}

type DelinquencyKpiTone = "blue" | "red" | "green" | "yellow";

const RATE_NOTES: Record<DelinquencyKpiRateLevel, string> = {
  good: "Meta ideal: ≤ 3% · dentro da meta",
  warning: "Meta ideal: ≤ 3% · aceitável até 5%",
  critical: "Acima do limite aceitável de 5%",
};

const RATE_TONES: Record<DelinquencyKpiRateLevel, DelinquencyKpiTone> = {
  good: "green",
  warning: "yellow",
  critical: "red",
};

export interface DelinquencyKpiCard {
  label: string;
  value: string;
  note: string;
  tone: DelinquencyKpiTone;
  action: boolean;
}

const ACCENTS: Record<DelinquencyKpiTone, string> = {
  blue: "#2878bd",
  red: "#ff1744",
  green: "#16856b",
  yellow: "#ffff8d",
};

export function buildDelinquencyKpiCards(data: DelinquencyKpiData): DelinquencyKpiCard[] {
  return [
    {
      label: "Total depositado",
      value: formatCurrency(data.deposited),
      note: `${data.monthCount} meses analisados`,
      tone: "blue",
      action: false,
    },
    {
      label: "Total devolvido",
      value: formatCurrency(data.returned),
      note: `${formatPercent(data.rate)} do volume depositado`,
      tone: "red",
      action: false,
    },
    {
      label: "Taxa de devolução",
      value: formatPercent(data.rate),
      note: RATE_NOTES[data.rateLevel],
      tone: RATE_TONES[data.rateLevel],
      action: false,
    },
    {
      label: "Credores reincidentes",
      value: String(data.recurring),
      note: "Clique para ver os credores e a análise",
      tone: data.recurring > 3 ? "yellow" : "green",
      action: data.recurring > 0,
    },
  ];
}

function KpiCardContent({ card }: { card: DelinquencyKpiCard }) {
  return (
    <>
      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {card.label}
      </span>
      <span className="mt-2 block break-words text-2xl font-semibold tracking-tight text-slate-900">
        {card.value}
      </span>
      <span className="mt-1 block text-xs leading-5 text-slate-500">{card.note}</span>
    </>
  );
}

export function DelinquencyKpis({
  data,
  onOpenRecurring,
  recurringTriggerRef,
}: DelinquencyKpisProps) {
  const cards = buildDelinquencyKpiCards(data);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const className =
          "rounded-2xl border border-slate-200 border-t-4 bg-white p-5 text-left shadow-sm";
        const style = { borderTopColor: ACCENTS[card.tone] };

        if (card.action && card.label === "Credores reincidentes") {
          return (
            <button
              key={card.label}
              ref={recurringTriggerRef}
              type="button"
              onClick={onOpenRecurring}
              aria-label={`Credores reincidentes: ${card.value}. Abrir análise`}
              className={`${className} hover:bg-slate-50`}
              style={style}
            >
              <KpiCardContent card={card} />
            </button>
          );
        }

        return (
          <article key={card.label} className={className} style={style}>
            <KpiCardContent card={card} />
          </article>
        );
      })}
    </div>
  );
}
