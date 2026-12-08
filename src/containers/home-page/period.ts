import { MONTHS, type MonthName } from "@/types";

export const FALLBACK_END_INDEX = MONTHS.indexOf("Setembro");

export interface HomeSelection {
  start: number;
  end: number;
}

export function defaultEndIndex(activeMonths: readonly MonthName[]): number {
  if (!activeMonths.length) return FALLBACK_END_INDEX;

  const index = MONTHS.indexOf(activeMonths.at(-1)!);

  return index >= 0 ? index : FALLBACK_END_INDEX;
}

export function effectiveEndIndex(
  start: number,
  end: number | null,
  activeMonths: readonly MonthName[],
): number {
  return end ?? Math.max(start, defaultEndIndex(activeMonths));
}

export function applyStartChange(start: number, end: number, next: number): HomeSelection {
  return { start: next, end: next > end ? next : end };
}

export function applyEndChange(start: number, end: number, next: number): HomeSelection {
  return { start: next < start ? next : start, end: next };
}
