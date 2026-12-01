export const YEAR = 2026 as const;

export const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

export type MonthName = (typeof MONTHS)[number];

export const MONTH_CODES = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export type MonthCode = (typeof MONTH_CODES)[number];

export type MonthIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export function isMonthIndex(value: number): value is MonthIndex {
  return Number.isInteger(value) && value >= 0 && value <= 11;
}

export function monthName(index: MonthIndex): MonthName {
  return MONTHS[index];
}
