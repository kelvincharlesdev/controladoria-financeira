export type DebtHealthTone = "green" | "yellow" | "red" | "blue" | "indigo";

export interface DebtHealthCardProps {
  subtitle: string;
  tone: DebtHealthTone;
  healthy: boolean;
  headline: string;
  copy: string;
  averages: { debtService: string; revenue: string };
}

const BORDER_COLORS: Record<DebtHealthTone, string> = {
  green: "#16856b",
  yellow: "#d7a928",
  red: "#d94b4b",
  blue: "#315fb5",
  indigo: "#3559a8",
};

export function DebtHealthCard({
  subtitle,
  tone,
  healthy,
  headline,
  copy,
  averages,
}: DebtHealthCardProps) {
  return (
    <article
      className="rounded-2xl border border-slate-200 border-t-4 bg-white p-6 shadow-sm"
      style={{ borderTopColor: BORDER_COLORS[tone] }}
    >
      <h2 className="text-lg font-semibold text-slate-900">É saudável pagar esse valor?</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">{subtitle}</p>
      <p
        className="mt-3 text-xl font-bold"
        style={{ color: healthy ? "#16856b" : "#b42318" }}
      >
        {headline}
      </p>
      <p className="mt-2 text-sm leading-6 text-slate-700">{copy}</p>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Média mensal do serviço da dívida: <strong>{averages.debtService}</strong>. Faturamento
        médio mensal: <strong>{averages.revenue}</strong>.
      </p>
    </article>
  );
}
