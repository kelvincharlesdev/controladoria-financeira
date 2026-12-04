import { MONTHS, type ExpenseGroup, type MonthName, type Revenue } from "@/types";

export interface ActiveMonthInput {
  expenseGroups?: readonly ExpenseGroup[];
  revenue?: Pick<Revenue, "totals"> | null;
}

export function recalculateActiveMonths(data: ActiveMonthInput): MonthName[] {
  const hasValues = (monthIndex: number): boolean => {
    const expense = (data.expenseGroups ?? []).some(
      (group) => Math.abs(Number(group.actual?.[monthIndex]) || 0) > 0,
    );
    const revenue = (data.revenue?.totals ?? []).some(
      (month) =>
        month.month === MONTHS[monthIndex] &&
        Math.abs(Number(month.revenue) || 0) > 0,
    );

    return expense || revenue;
  };

  let last = -1;
  for (let index = 0; index < MONTHS.length; index++) {
    if (hasValues(index)) last = index;
  }

  const active = MONTHS.slice(0, Math.max(0, last + 1));

  return active.length ? [...active] : MONTHS.slice(0, 1);
}
