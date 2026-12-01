import type { MonthName } from "@/types";

export interface MonthRange {
  start: number;
  end: number;
  months: MonthName[];
}

export function selectMonthRange(
  activeMonths: readonly MonthName[],
  start: number,
  end: number,
): MonthRange {
  const first = Math.min(start, end);
  const last = Math.max(start, end);

  return {
    start: first,
    end: last,
    months: activeMonths.slice(first, last + 1),
  };
}
