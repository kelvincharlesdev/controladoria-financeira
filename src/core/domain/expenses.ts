import { average, normalizeText, safeDivide, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { MonthRange } from "./month-selection";

export type ExpenseField = "actual" | "budget";

export interface MonthlyGroup {
  actual: readonly number[];
  budget?: readonly number[];
}

export interface CategorizedMonthlyGroup extends MonthlyGroup {
  category: string;
}

export interface DreMonthlyGroup extends MonthlyGroup {
  dre: string;
}

export interface CategoryTotal {
  category: string;
  total: number;
}

export interface GroupTotal {
  group: string;
  total: number;
}

export interface CategoryVolatility {
  category: string;
  ratio: number;
}

const FINANCING_CASH_MOVEMENTS = [
  "emprestimos bancarios rotativo",
  "pagamento de emprestimos",
  "estorno de antecipacao de titulos",
];

export function isFinancingCashMovement(category: string | null | undefined): boolean {
  const normalized = normalizeText(category ?? "");

  return FINANCING_CASH_MOVEMENTS.some((term) => normalized.includes(term));
}

export function isManagerialExpenseCategory(
  item: { category: string } | null | undefined,
): boolean {
  if (!item) return false;

  return !isFinancingCashMovement(item.category);
}

export function filterManagerialExpenseGroups<T extends DreMonthlyGroup & { category: string }>(
  groups: readonly T[],
  dre = "all",
): T[] {
  return groups.filter(
    (group) => (dre === "all" || group.dre === dre) && isManagerialExpenseCategory(group),
  );
}

export function aggregateExpenses(
  groups: readonly MonthlyGroup[],
  range: MonthRange,
  field: ExpenseField,
): number[] {
  return range.months.map((month) => {
    const monthIndex = MONTHS.indexOf(month);

    return sum(groups.map((group) => group[field]?.[monthIndex] ?? 0));
  });
}

export function selectedMonthValues(
  group: MonthlyGroup,
  range: MonthRange,
  field: ExpenseField,
): number[] {
  return range.months.map((month) => Number(group[field]?.[MONTHS.indexOf(month)] ?? 0));
}

export function buildCategoryTotals(
  groups: readonly (CategorizedMonthlyGroup & { dre: string })[],
  range: MonthRange,
): CategoryTotal[] {
  return groups
    .map((group) => ({
      category: group.category,
      total: sum(selectedMonthValues(group, range, "actual")),
    }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);
}

export function buildGroupTotals(
  groups: readonly DreMonthlyGroup[],
  range: MonthRange,
): GroupTotal[] {
  const totals = new Map<string, number>();

  groups.forEach((group) => {
    const total = sum(selectedMonthValues(group, range, "actual"));
    totals.set(group.dre, (totals.get(group.dre) ?? 0) + total);
  });

  return [...totals.entries()]
    .map(([group, total]) => ({ group, total }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);
}

export function concentration(part: number, total: number): number | null {
  return total > 0 ? safeDivide(part, total) : null;
}

export function groupActualForRange(
  groups: readonly (DreMonthlyGroup & { category: string })[],
  groupName: string,
  range: MonthRange,
): number {
  const key = normalizeText(groupName ?? "");

  return sum(
    groups
      .filter((group) => normalizeText(group.dre) === key && isManagerialExpenseCategory(group))
      .map((group) => sum(selectedMonthValues(group, range, "actual"))),
  );
}

export function expenseDreOptions(groups: readonly { dre: string }[]): string[] {
  return [...new Set(groups.map((group) => group.dre))].sort();
}

export function movingAverage(values: readonly number[], windowSize = 3): number[] {
  return values.map((_, index) => {
    const start = Math.max(0, index - windowSize + 1);

    return average(values.slice(start, index + 1));
  });
}

export function linearTrend(values: readonly number[]): number {
  if (values.length < 2) return 0;

  const firstHalf = average(values.slice(0, Math.ceil(values.length / 2)));
  const secondHalf = average(values.slice(Math.floor(values.length / 2)));

  return safeDivide(secondHalf - firstHalf, Math.abs(firstHalf));
}

export function expenseCategoryTotals(
  groups: readonly (DreMonthlyGroup & { category: string })[],
  range: MonthRange,
): CategoryTotal[] {
  return buildCategoryTotals(groups, range);
}

export function expenseVolatility(
  groups: readonly (DreMonthlyGroup & { category: string })[],
  range: MonthRange,
): CategoryVolatility | null {
  if (!range.months.length) return null;

  const rows = groups
    .map((group) => {
      const values = selectedMonthValues(group, range, "actual");
      const mean = average(values);
      const max = Math.max(...values);

      return { category: group.category, ratio: safeDivide(max - mean, mean) };
    })
    .sort((a, b) => b.ratio - a.ratio);

  return rows[0] ?? null;
}
