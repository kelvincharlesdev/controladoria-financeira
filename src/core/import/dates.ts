import * as XLSX from "xlsx";

import { normalizeText } from "@/core/format";
import { MONTHS, type MonthName } from "@/types";

const SHORT_MONTHS = [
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

export interface MonthColumn {
  index: number;
  monthIndex: number;
  month: MonthName;
}

export function monthIndexFromValue(value: unknown): number {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.getFullYear() === 2026 ? value.getMonth() : -1;
  }

  if (typeof value === "number" && value > 30000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    return parsed && parsed.y === 2026 && parsed.m ? parsed.m - 1 : -1;
  }

  const key = normalizeText(value).replace(/\./g, "");
  const direct = MONTHS.findIndex((month) => normalizeText(month) === key);
  if (direct >= 0) return direct;

  const shortIndex = SHORT_MONTHS.findIndex(
    (month) => key === month || key.startsWith(`${month}/`) || key.startsWith(`${month}-`),
  );
  if (shortIndex >= 0) return shortIndex;

  const text = String(value ?? "").trim();
  const iso = text.match(/^(20\d{2})[-/]([01]?\d)[-/]([0-3]?\d)/);
  if (iso && Number(iso[1]) === 2026) {
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? month - 1 : -1;
  }

  const br = text.match(/^([0-3]?\d)[-/]([01]?\d)[-/](20\d{2})/);
  if (br && Number(br[3]) === 2026) {
    const month = Number(br[2]);
    const day = Number(br[1]);
    return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? month - 1 : -1;
  }

  return -1;
}

export function detectMonthColumns(headerRow: readonly unknown[]): MonthColumn[] {
  const columns: MonthColumn[] = [];

  (headerRow ?? []).forEach((value, index) => {
    const monthIndex = monthIndexFromValue(value);
    if (monthIndex >= 0) {
      columns.push({ index, monthIndex, month: MONTHS[monthIndex] });
    }
  });

  return columns;
}
