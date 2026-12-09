import {
  aggregateDelinquencyCreditors,
  buildDelinquencyMonthlySeries,
  buildDelinquencyRecords,
  buildDelinquencyRecurringRows,
  delinquencyAvailableMonths,
  delinquencyCreditorNames,
  delinquencyInsights,
  delinquencyRecurringSummary,
  delinquencyRisk,
  delinquencyTotals,
  delinquencyTrend,
  filterDelinquencyCreditors,
  isRecurringCreditor,
  selectMonthRange,
} from "@/core/domain";
import type {
  DelinquencyCreditorAggregate,
  DelinquencyInsight,
  DelinquencyMonthlyPoint,
  DelinquencyRecord,
  DelinquencyRecurringRow,
  DelinquencyRecurringSummary,
  DelinquencyRiskBucket,
  DelinquencyTotals,
  DelinquencyTrend,
} from "@/core/domain";
import { MONTHS, type AppData, type MonthName } from "@/types";

export type DelinquencyRiskFilter = DelinquencyRiskBucket;
export type DelinquencyRiskKey = "good" | "warning" | "critical";

export interface DelinquencyFilters {
  start: number | null;
  end: number | null;
  creditor: string;
  risk: DelinquencyRiskFilter;
}

export interface DelinquencyMonthOption {
  index: number;
  month: MonthName;
}

export interface DelinquencyConcentrationItem {
  name: string;
  returned: number;
  rate: number;
  risk: DelinquencyRiskKey;
}

export interface DelinquencyRankingItem {
  name: string;
  deposited: number;
  returned: number;
  rate: number;
  risk: { key: DelinquencyRiskKey; label: string };
}

export interface DelinquencyView {
  start: number;
  end: number;
  months: MonthName[];
  monthOptions: DelinquencyMonthOption[];
  creditorOptions: string[];
  records: DelinquencyRecord[];
  monthly: DelinquencyMonthlyPoint[];
  totals: DelinquencyTotals;
  rateLevel: DelinquencyRiskKey;
  trend: DelinquencyTrend;
  creditors: DelinquencyCreditorAggregate[];
  recurringCount: number;
  insights: DelinquencyInsight[];
  concentration: DelinquencyConcentrationItem[];
  ranking: DelinquencyRankingItem[];
  recurring: DelinquencyRecurringSummary & { rows: DelinquencyRecurringRow[] };
}

function resolveMonthIndex(
  value: number | null,
  options: readonly DelinquencyMonthOption[],
  fallback: number,
): number {
  if (value === null) return fallback;

  return options.some((option) => option.index === value) ? value : fallback;
}

function riskKey(rate: number): DelinquencyRiskKey {
  return delinquencyRisk(rate).key;
}

export function buildDelinquencyView(
  data: Pick<AppData, "delinquency">,
  activeMonths: readonly MonthName[],
  filters: DelinquencyFilters,
): DelinquencyView {
  const monthOptions = delinquencyAvailableMonths(data.delinquency).map((month) => ({
    index: MONTHS.indexOf(month),
    month,
  }));
  const firstIndex = monthOptions[0]?.index ?? 0;
  const lastIndex = monthOptions.at(-1)?.index ?? firstIndex;
  const start = resolveMonthIndex(filters.start, monthOptions, firstIndex);
  const end = resolveMonthIndex(filters.end, monthOptions, lastIndex);
  const creditorOptions = delinquencyCreditorNames(data.delinquency);
  const creditor =
    filters.creditor === "all" || creditorOptions.includes(filters.creditor)
      ? filters.creditor
      : "all";
  const range = selectMonthRange(activeMonths, start, end);
  const records = buildDelinquencyRecords(data.delinquency, range, creditor);
  const monthly = buildDelinquencyMonthlySeries(records, range);
  const totals = delinquencyTotals(records);
  const trend = delinquencyTrend(monthly);
  const allCreditors = aggregateDelinquencyCreditors(records);
  const creditors = filterDelinquencyCreditors(allCreditors, filters.risk);
  const recurringCreditors = creditors.filter(isRecurringCreditor);
  const recurringRows = buildDelinquencyRecurringRows(
    records,
    recurringCreditors,
    range,
  ).sort(
    (a, b) => b.creditor.returned - a.creditor.returned || b.creditor.rate - a.creditor.rate,
  );
  const recurring = {
    ...delinquencyRecurringSummary(records, recurringCreditors),
    rows: recurringRows,
  };
  const concentration = [...creditors]
    .sort((a, b) => b.returned - a.returned)
    .slice(0, 7)
    .map((item) => ({
      name: item.name,
      returned: item.returned,
      rate: item.rate,
      risk: riskKey(item.rate),
    }));
  const ranking = [...creditors]
    .sort((a, b) => b.rate - a.rate || b.returned - a.returned)
    .slice(0, 12)
    .map((item) => ({
      name: item.name,
      deposited: item.deposited,
      returned: item.returned,
      rate: item.rate,
      risk: { key: riskKey(item.rate), label: delinquencyRisk(item.rate).label },
    }));

  return {
    start,
    end,
    months: range.months,
    monthOptions,
    creditorOptions,
    records,
    monthly,
    totals,
    rateLevel: riskKey(totals.rate),
    trend,
    creditors,
    recurringCount: recurringRows.length,
    insights: delinquencyInsights(monthly, creditors, totals.rate),
    concentration,
    ranking,
    recurring,
  };
}
