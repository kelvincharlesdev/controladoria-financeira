import {
  budgetActionPriorities,
  budgetDeviationInsights,
  buildBudgetGroupMetrics,
  buildBudgetProjection,
  buildBudgetSeries,
  expenseDreOptions,
  selectMonthRange,
} from "@/core/domain";
import type { BudgetProjectionView, BudgetSeries } from "@/core/domain";
import { formatCurrency, formatPercent } from "@/core/format";
import type { AppData, MonthName } from "@/types";

export interface BudgetFilters {
  start: number | null;
  end: number | null;
  dre: string;
}

export interface BudgetMonthOption {
  index: number;
  month: MonthName;
}

export type BudgetKpiTone = "navy" | "blue" | "green" | "red" | "yellow";

export interface BudgetKpiModel {
  label: string;
  value: string;
  note: string;
  tone: BudgetKpiTone;
}

export type BudgetInsightKind = "accumulated" | "worst-pressure" | "latest-over" | "financial";

export type BudgetLevel = "good" | "warning" | "critical";

export interface BudgetInsightModel {
  kind: BudgetInsightKind;
  level: BudgetLevel;
  execution?: number;
  totalActual?: number;
  totalBudget?: number;
  group?: string;
  deviation?: number;
  monthsOver?: number;
  monthCount?: number;
  drivers?: string[];
  latestMonth?: MonthName;
  latestActual?: number;
  latestBudget?: number;
  latestExecution?: number;
}

export type BudgetPrioritySuffix = "vendas" | "financeiras" | "administrativas" | null;

export interface BudgetPriorityDriver {
  category: string;
  total: number;
}

export interface BudgetPriorityModel {
  category: string;
  deviation: number;
  execution: number;
  monthsOver: number;
  monthCount: number;
  recurring: boolean;
  level: "critical" | "warning";
  drivers: BudgetPriorityDriver[];
  suffix: BudgetPrioritySuffix;
  latestDeviation: number | null;
}

export interface BudgetTableCategory {
  category: string;
  total: number;
}

export type BudgetSituationKey = "good" | "warning" | "critical";

export interface BudgetSituation {
  key: BudgetSituationKey;
  label: string;
}

export interface BudgetTableRow {
  category: string;
  budget: number;
  actual: number;
  deviation: number;
  execution: number;
  unbudgeted: boolean;
  executionDisplay: string;
  situation: BudgetSituation;
  categories: BudgetTableCategory[];
}

export interface BudgetView {
  start: number;
  end: number;
  months: MonthName[];
  monthOptions: BudgetMonthOption[];
  dreOptions: string[];
  dre: string;
  singleMonth: boolean;
  series: BudgetSeries;
  kpis: BudgetKpiModel[];
  projection: BudgetProjectionView;
  trend: { months: string[]; actual: number[]; budget: number[] };
  groups: BudgetTableRow[];
  insights: BudgetInsightModel[];
  priorities: BudgetPriorityModel[];
}

function resolveIndex(
  value: number | null,
  options: readonly BudgetMonthOption[],
  fallback: number,
): number {
  if (value === null) return fallback;

  return options.some((option) => option.index === value) ? value : fallback;
}

export function buildBudgetView(
  data: Pick<AppData, "expenseGroups" | "budgetGroups" | "dataQuality">,
  activeMonths: readonly MonthName[],
  filters: BudgetFilters,
): BudgetView {
  const monthOptions = activeMonths.map((month, index) => ({ index, month }));
  const firstIndex = monthOptions[0]?.index ?? 0;
  const lastIndex = monthOptions.at(-1)?.index ?? firstIndex;
  const start = resolveIndex(filters.start, monthOptions, firstIndex);
  const end = resolveIndex(filters.end, monthOptions, lastIndex);
  const range = selectMonthRange(activeMonths, start, end);
  const dreOptions = expenseDreOptions(data.budgetGroups);
  const dre = filters.dre === "all" || dreOptions.includes(filters.dre) ? filters.dre : "all";
  const filteredGroups = data.budgetGroups.filter((group) => dre === "all" || group.dre === dre);
  const series = buildBudgetSeries({
    budgetGroups: filteredGroups,
    expenseGroups: data.expenseGroups,
    range,
  });
  const metrics = buildBudgetGroupMetrics(filteredGroups, data.expenseGroups, range);
  const projection = buildBudgetProjection({
    budgetGroups: filteredGroups,
    expenseGroups: data.expenseGroups,
    range,
    activeMonthCount: activeMonths.length,
    asOf: data.dataQuality.baseCutoffDate ?? "",
  });
  const singleMonth = range.months.length === 1;
  const comparableLatest = series.latestBudget > 0;
  const latestTone: BudgetKpiTone = !comparableLatest
    ? "yellow"
    : series.latestDeviation > 0.08
      ? "red"
      : "green";
  const kpis: BudgetKpiModel[] = [
    {
      label: singleMonth ? "Orçamento do mês" : "Orçamento acumulado",
      value: formatCurrency(series.totalBudget),
      note: `${range.months.length} ${singleMonth ? "mês analisado" : "meses analisados"}`,
      tone: "navy",
    },
    {
      label: "Realizado acumulado",
      value: formatCurrency(series.totalActual),
      note: `${formatPercent(series.execution)} de execução`,
      tone: "blue",
    },
    {
      label: "Desvio acumulado",
      value: formatCurrency(series.deviation),
      note: series.deviation > 0 ? "Acima do orçamento" : "Abaixo do orçamento",
      tone: series.deviation > 0 ? "red" : "green",
    },
    {
      label: comparableLatest
        ? series.latestDeviation > 0
          ? "Estouro do último mês"
          : "Folga do último mês"
        : "Último mês sem orçamento comparável",
      value: comparableLatest ? formatPercent(Math.abs(series.latestDeviation)) : "—",
      note: comparableLatest
        ? series.latestDeviation > 0
          ? "Acima do orçamento gerencial comparável"
          : "Abaixo do orçamento gerencial comparável"
        : "Sem orçamento comparável no último mês",
      tone: latestTone,
    },
  ];
  const groups: BudgetTableRow[] = [...metrics]
    .sort((a, b) => b.deviation - a.deviation)
    .map((item) => {
      const unbudgeted = item.budget === 0 && item.actual > 0;
      return {
        category: item.category,
        budget: item.budget,
        actual: item.actual,
        deviation: item.deviation,
        execution: item.execution,
        unbudgeted,
        executionDisplay: unbudgeted ? "—" : formatPercent(item.execution),
        situation: budgetSituationFor(item.budget, item.actual, item.execution),
        categories: item.categories.map((category) => ({
          category: category.category,
          total: category.total,
        })),
      };
    });

  return {
    start: range.start,
    end: range.end,
    months: range.months,
    monthOptions,
    dreOptions,
    dre,
    singleMonth,
    series,
    kpis,
    projection,
    trend: {
      months: [...range.months],
      actual: series.actualMonthly,
      budget: series.budgetMonthly,
    },
    groups,
    insights: budgetDeviationInsights({ metrics, range }),
    priorities: budgetActionPriorities({ metrics, range }),
  };
}

function budgetSituationFor(budget: number, actual: number, execution: number): BudgetSituation {
  if (budget === 0 && actual > 0) {
    return { key: "critical", label: "Sem orçamento" };
  }
  if (execution > 1.08) {
    return { key: "critical", label: "Crítico" };
  }
  if (execution > 1) {
    return { key: "warning", label: "Atenção" };
  }
  return { key: "good", label: "Controlado" };
}
