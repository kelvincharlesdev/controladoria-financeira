import { formatCurrency, formatPercent } from "@/core/format";

export type BudgetPrioritySuffix = "vendas" | "financeiras" | "administrativas" | null;

export interface BudgetPriorityDriver {
  category: string;
  total: number;
}

export interface BudgetPriorityItem {
  category: string;
  deviation: number;
  execution: number;
  monthsOver: number;
  monthCount: number;
  recurring: boolean;
  level: "critical" | "warning";
  drivers: readonly BudgetPriorityDriver[];
  suffix: BudgetPrioritySuffix;
  latestDeviation: number | null;
}

export interface BudgetActionPlanProps {
  priorities: readonly BudgetPriorityItem[];
}

const SUFFIX_GUIDANCE: Record<Exclude<BudgetPrioritySuffix, null>, string> = {
  vendas:
    " A comissão agora possui orçamento próprio e participa normalmente do desvio do grupo, junto com Marketing, Tráfego Pago, Eventos, Viagens e demais componentes.",
  financeiras:
    " No realizado gerencial, principal/amortização, rotativo e estorno de antecipação ficam fora; investigue juros, multas, tarifas, IOF e demais custos financeiros efetivos.",
  administrativas:
    " Verifique contratos e recorrências das maiores categorias antes de cortar itens pontuais.",
};

export function buildBudgetPriorityContent(item: BudgetPriorityItem): {
  title: string;
  text: string;
} {
  const driverText = item.drivers.length
    ? item.drivers
        .map((driver) => `${driver.category} (${formatCurrency(driver.total)})`)
        .join(", ")
    : "as categorias com maior movimento";
  const guidance = `Abra ${item.category} e revise primeiro ${driverText}.${
    item.suffix ? SUFFIX_GUIDANCE[item.suffix] : ""
  }`;
  const executionText = Number.isFinite(item.execution) ? formatPercent(item.execution) : "—";
  const latestNote =
    item.latestDeviation !== null && item.latestDeviation <= 0
      ? ` No último mês, porém, o grupo ficou ${formatCurrency(
          Math.abs(item.latestDeviation),
        )} abaixo do orçamento.`
      : "";

  return {
    title: `${item.category} · ${formatCurrency(item.deviation)} acima`,
    text: `${executionText} de execução · ${item.monthsOver}/${
      item.monthCount
    } meses acima do orçamento${item.recurring ? " · pressão recorrente" : ""}. ${guidance}${latestNote}`,
  };
}

export function BudgetActionPlan({ priorities }: BudgetActionPlanProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Onde agir primeiro</h2>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
        Prioridade calculada pelo desvio acumulado, recorrência mensal e categorias que mais
        pressionam cada Grupo Omie.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {priorities.length ? (
          priorities.map((item, index) => {
            const content = buildBudgetPriorityContent(item);

            return (
              <div
                key={item.category}
                className={`rounded-xl border p-4 ${
                  item.level === "critical"
                    ? "border-red-200 bg-red-50 text-red-950"
                    : "border-amber-200 bg-amber-50 text-amber-950"
                }`}
              >
                <strong className="block text-sm font-semibold">
                  {index + 1}. {content.title}
                </strong>
                <span className="mt-1 block text-sm leading-6">{content.text}</span>
              </div>
            );
          })
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <strong className="block text-sm font-semibold">
              Nenhum Grupo Omie acima do orçamento no período
            </strong>
            <span className="mt-1 block text-sm leading-6">
              Mantenha o acompanhamento das categorias com maior concentração e da projeção do mês
              em andamento.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
