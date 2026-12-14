import {
  buildManagerialMonthlySeries,
  DEBT_MAX_PRESSURE,
  DEBT_MIN_COVERAGE,
  DEBT_WARNING_PRESSURE,
  DEBT_WEAK_COVERAGE,
  evaluateDebtHealth,
} from "@/core/domain";
import { formatCurrency, formatNumber, formatPercent, sum } from "@/core/format";
import type { AppData, DebtProjection } from "@/types";

export type DebtTone = "blue" | "indigo" | "green" | "yellow" | "red";
export type DebtCellTone = "green" | "yellow" | "red";

export interface DebtKpiCard {
  label: string;
  value: string;
  note: string;
  tone: DebtTone;
}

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

export interface DebtHealthModel {
  tone: DebtTone;
  healthy: boolean;
  headline: string;
  copy: string;
  averages: { debtService: string; revenue: string };
}

export interface DebtNewDebtModel {
  allowed: boolean;
  headline: string;
  copy: string;
}

export interface DebtAnalysisModel {
  periodPill: string;
  healthSubtitle: string;
  kpis: DebtKpiCard[];
  health: DebtHealthModel;
  newDebt: DebtNewDebtModel;
  monthlyRows: DebtMonthlyRow[];
  methodNote: string;
}

export interface DebtProjectionKpi {
  label: string;
  value: string;
  detail: string;
}

export interface DebtProjectionChart {
  labels: string[];
  totals: number[];
}

export interface DebtYearRow {
  year: string;
  total: string;
  average: string;
  peak: string;
}

export interface DebtInstitutionRow {
  name: string;
  total: string;
  lastMonth: string;
}

export interface DebtDetailRow {
  month: string;
  values: string[];
  total: string;
}

export interface DebtDetailModel {
  institutions: string[];
  rows: DebtDetailRow[];
}

export interface DebtProjectionModel {
  kpis: DebtProjectionKpi[];
  lineChart: DebtProjectionChart;
  institutionChart: DebtProjectionChart;
  yearRows: DebtYearRow[];
  institutionRows: DebtInstitutionRow[];
  detail: DebtDetailModel;
}

export interface DebtView {
  analysis: DebtAnalysisModel;
  projection: DebtProjectionModel | null;
}

const METHOD_NOTE =
  "A pressão consolidada é calculada pelo serviço total da dívida dividido pelo faturamento acumulado dos meses fechados. A cobertura consolidada considera somente os meses em que há geração gerencial e serviço da dívida informado, dividindo a geração acumulada pelo serviço correspondente. O serviço da dívida segue a regra do painel: empréstimos bancários rotativos + pagamentos de principal/amortização + juros sobre empréstimos. A classificação SIM/NÃO segue os critérios gerenciais definidos: pressão ≤ 5% e cobertura ≥ 1,20x. O mês atual permanece visível na tabela, mas não entra nos indicadores consolidados até o fechamento do mês.";

export function referenceMonthIndex(baseCutoffDate: string | null | undefined): number {
  const match = /^(\d{4})-(\d{2})-\d{2}/.exec(baseCutoffDate ?? "");
  if (!match) return 12;

  const month = Number(match[2]);

  return month >= 1 && month <= 12 ? month - 1 : 12;
}

function formatCoverage(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";

  return `${formatNumber(value)}x`;
}

function pressureTone(value: number | null): DebtCellTone | null {
  if (value === null) return null;
  if (value <= DEBT_MAX_PRESSURE) return "green";
  if (value <= DEBT_WARNING_PRESSURE) return "yellow";

  return "red";
}

function coverageTone(value: number | null): DebtCellTone | null {
  if (value === null) return null;
  if (value >= DEBT_MIN_COVERAGE) return "green";
  if (value >= DEBT_WEAK_COVERAGE) return "yellow";

  return "red";
}

function projectionMonthLabel(month: string): string {
  const [year, monthNumber] = month.split("-");
  const date = new Date(Number(year), Number(monthNumber) - 1, 1);

  return date.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
}

function buildProjection(debtProjection: DebtProjection | undefined): DebtProjectionModel | null {
  if (!debtProjection || !debtProjection.months.length) return null;

  const { institutions, months } = debtProjection;
  const label = projectionMonthLabel;
  const totals = months.map((item) => item.total);
  const totalFuture = sum(totals);
  const initial = totals[0] ?? 0;
  const final = totals[totals.length - 1] ?? 0;
  const peak = Math.max(...totals);
  const peakIndex = totals.indexOf(peak);

  const kpis: DebtProjectionKpi[] = [
    {
      label: "Total de parcelas futuras",
      value: formatCurrency(totalFuture),
      detail: "Soma dos compromissos projetados",
    },
    {
      label: "Compromisso inicial",
      value: formatCurrency(initial),
      detail: label(months[0].month),
    },
    {
      label: "Pico mensal",
      value: formatCurrency(peak),
      detail: label(months[peakIndex].month),
    },
    {
      label: "Último compromisso mensal",
      value: formatCurrency(final),
      detail: label(months[months.length - 1].month),
    },
    {
      label: "Redução mensal no período",
      value: formatCurrency(initial - final),
      detail: "Comparação entre início e fim",
    },
  ];

  const institutionRaw = institutions.map((name, index) => {
    let total = 0;
    let lastMonth = "-";

    months.forEach((item) => {
      const value = Number(item.values[index] || 0);
      total += value;
      if (value > 0) lastMonth = label(item.month);
    });

    return { name, total, lastMonth };
  });

  const institutionRows: DebtInstitutionRow[] = institutionRaw.map((item) => ({
    name: item.name,
    total: formatCurrency(item.total),
    lastMonth: item.lastMonth,
  }));

  const sortedInstitutions = [...institutionRaw].sort((a, b) => b.total - a.total);

  const years = new Map<string, number[]>();
  months.forEach((item) => {
    const year = item.month.substring(0, 4);
    const values = years.get(year) ?? [];
    values.push(item.total);
    years.set(year, values);
  });

  const yearRows: DebtYearRow[] = [...years.entries()].map(([year, values]) => {
    const total = sum(values);

    return {
      year,
      total: formatCurrency(total),
      average: formatCurrency(total / values.length),
      peak: formatCurrency(Math.max(...values)),
    };
  });

  const detail: DebtDetailModel = {
    institutions,
    rows: months.map((item) => ({
      month: label(item.month),
      values: item.values.map((value) => formatCurrency(value)),
      total: formatCurrency(item.total),
    })),
  };

  return {
    kpis,
    lineChart: { labels: months.map((item) => label(item.month)), totals },
    institutionChart: {
      labels: sortedInstitutions.map((item) => item.name),
      totals: sortedInstitutions.map((item) => item.total),
    },
    yearRows,
    institutionRows,
    detail,
  };
}

export function buildDebtView(
  data: Pick<
    AppData,
    "revenue" | "expenseGroups" | "budgetGroups" | "debtProjection" | "dataQuality"
  >,
): DebtView {
  const allRows = buildManagerialMonthlySeries({
    revenue: data.revenue,
    expenseGroups: data.expenseGroups,
    budgetGroups: data.budgetGroups,
  });
  const rows = allRows.filter(
    (row) => row.revenue > 0 || row.debtService > 0 || row.totalExpenses > 0,
  );
  const reference = referenceMonthIndex(data.dataQuality.baseCutoffDate);
  const health = evaluateDebtHealth({ rows: allRows, referenceMonthIndex: reference });

  const firstMonth = rows.length ? rows[0].month : "—";
  const lastMonth = rows.length ? rows[rows.length - 1].month : "—";
  const periodLabel = rows.length ? `${firstMonth} a ${lastMonth}` : "Aguardando dados";
  const pressureText = health.pressure === null ? "Sem base" : formatPercent(health.pressure);

  const kpis: DebtKpiCard[] = [
    {
      label: "Faturamento médio mensal",
      value: formatCurrency(health.averageRevenue),
      note: `${health.closedMonths.filter((row) => row.revenue > 0).length} mês(es) fechado(s) com faturamento`,
      tone: "blue",
    },
    {
      label: "Serviço médio mensal da dívida",
      value: formatCurrency(health.averageDebt),
      note: `${health.closedMonths.filter((row) => row.debtService > 0).length} mês(es) fechado(s) com pagamento`,
      tone: "yellow",
    },
    {
      label: "Pressão consolidada do período",
      value: pressureText,
      note: "Serviço da dívida ÷ faturamento acumulado",
      tone:
        health.pressure !== null && health.pressure <= DEBT_MAX_PRESSURE ? "green" : "red",
    },
    {
      label: "Cobertura consolidada",
      value: formatCoverage(health.coverage),
      note: "Geração acumulada ÷ serviço da dívida correspondente",
      tone:
        health.coverage !== null && health.coverage >= DEBT_MIN_COVERAGE ? "green" : "red",
    },
  ];

  const weakMonthText = health.weakMonths.length
    ? ` Atenção: a cobertura ficou abaixo de 1,00x em ${health.weakMonths.join(", ")}.`
    : " Não houve mês com cobertura abaixo de 1,00x entre os meses avaliáveis.";

  const copy = health.healthy
    ? `A pressão consolidada é ${pressureText}, dentro da meta de até 5%, e a cobertura consolidada é ${formatCoverage(health.coverage)}, acima do mínimo de 1,20x. Pelos critérios gerenciais definidos, o serviço da dívida está dentro da faixa estabelecida.${weakMonthText}`
    : `A pressão consolidada é ${pressureText} (meta: até 5%) e a cobertura consolidada é ${formatCoverage(health.coverage)} (meta: mínimo de 1,20x). Pelo menos um dos critérios não foi atingido. O serviço da dívida está fora da faixa saudável definida para a Kímika.${weakMonthText}`;

  const monthlyRows: DebtMonthlyRow[] = rows.map((row) => {
    const pressure =
      row.revenue > 0 ? row.debtService / row.revenue : null;
    const coverage =
      row.debtService > 0 &&
      row.generationBeforeDebt !== null &&
      Number.isFinite(Number(row.generationBeforeDebt))
        ? Number(row.generationBeforeDebt) / row.debtService
        : null;

    return {
      month: row.index === reference ? `${row.month} (parcial)` : row.month,
      revenue: formatCurrency(row.revenue),
      debtService: formatCurrency(row.debtService),
      pressure: pressure === null ? "—" : formatPercent(pressure),
      pressureTone: pressureTone(pressure),
      generation:
        row.generationBeforeDebt === null ? "—" : formatCurrency(row.generationBeforeDebt),
      coverage: formatCoverage(coverage),
      coverageTone: coverageTone(coverage),
    };
  });

  return {
    analysis: {
      periodPill: `${periodLabel} · conforme base importada`,
      healthSubtitle: `Análise consolidada dos meses fechados até ${lastMonth}`,
      kpis,
      health: {
        tone: health.healthy ? "green" : health.warning ? "yellow" : "red",
        healthy: health.healthy,
        headline: health.healthy
          ? "SIM — pagamento em faixa saudável"
          : "NÃO — pagamento fora da meta saudável",
        copy,
        averages: {
          debtService: formatCurrency(health.averageDebt),
          revenue: formatCurrency(health.averageRevenue),
        },
      },
      newDebt: {
        allowed: health.newDebtEligible,
        headline: health.newDebtEligible
          ? "SIM, para avaliar uma nova operação"
          : "NÃO, neste momento",
        copy: health.newDebtEligible
          ? "Os indicadores atuais atingem as metas gerenciais. Uma nova dívida ainda depende de simular a parcela adicional e confirmar que a cobertura continuará ≥ 1,20x."
          : "Os indicadores atuais não atendem simultaneamente às metas de pressão (≤ 5%) e cobertura (≥ 1,20x). Não recomendamos assumir novas parcelas neste momento.",
      },
      monthlyRows,
      methodNote: METHOD_NOTE,
    },
    projection: buildProjection(data.debtProjection),
  };
}
