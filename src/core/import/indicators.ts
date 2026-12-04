import * as XLSX from "xlsx";

import { normalizeText } from "@/core/format";
import {
  MONTHS,
  type Indicator,
  type IndicatorPoint,
  type ParserDiagnostic,
  type ParserResult,
} from "@/types";

import { findSheet } from "./sheet-matching";

interface IndicatorDefinition {
  id: string;
  name: string;
  min: number | null;
  max: number | null;
  formula: string;
  sourceKey: string;
}

const DEFINITIONS: readonly IndicatorDefinition[] = [
  {
    id: "current",
    name: "Liquidez Corrente",
    min: 2.5,
    max: 3.2,
    formula: "Ativo Circulante / Passivo Circulante",
    sourceKey: "liquidez corrente",
  },
  {
    id: "dry",
    name: "Liquidez Seca",
    min: 1.5,
    max: 1.8,
    formula: "(Ativo Circulante - Estoque) / Passivo Circulante",
    sourceKey: "liquidez seca",
  },
  {
    id: "immediate",
    name: "Liquidez Imediata",
    min: 0.25,
    max: 0.3,
    formula: "Disponível / Passivo Circulante",
    sourceKey: "liquidez imediata",
  },
  {
    id: "general",
    name: "Liquidez Geral",
    min: 1.6,
    max: 1.9,
    formula: "(AC + RLP) / (PC + ELP)",
    sourceKey: "liquidez geral",
  },
  {
    id: "solvency",
    name: "Grau de Solvência",
    min: 100,
    max: null,
    formula: "Ativo Total / (Passivo Circulante + Passivo Não Circulante)",
    sourceKey: "grau de solvencia",
  },
];

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

function validCalendarDate(date: CalendarDate): CalendarDate | null {
  if (date.month < 1 || date.month > 12) return null;
  if (date.day < 1 || date.day > 31) return null;

  return date;
}

function parseCalendarDate(value: unknown): CalendarDate | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return validCalendarDate({
      year: value.getFullYear(),
      month: value.getMonth() + 1,
      day: value.getDate(),
    });
  }

  if (typeof value === "number" && value > 30000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed?.y && parsed?.m && parsed?.d) {
      return validCalendarDate({
        year: parsed.y,
        month: parsed.m,
        day: parsed.d,
      });
    }
    return null;
  }

  if (typeof value === "string") {
    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      return validCalendarDate({
        year: Number(iso[1]),
        month: Number(iso[2]),
        day: Number(iso[3]),
      });
    }

    const br = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
    if (br) {
      return validCalendarDate({
        year: Number(br[3]),
        month: Number(br[2]),
        day: Number(br[1]),
      });
    }
  }

  const candidate = new Date(value as string | number);
  if (Number.isNaN(candidate.getTime())) return null;

  return validCalendarDate({
    year: candidate.getFullYear(),
    month: candidate.getMonth() + 1,
    day: candidate.getDate(),
  });
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function parseIndicators(
  workbook: XLSX.WorkBook,
  todayIso: string,
): ParserResult<Indicator[]> {
  const diagnostics: ParserDiagnostic[] = [];
  const sheetName = findSheet(workbook.SheetNames, "Indicadores");

  if (!sheetName) {
    diagnostics.push({
      code: "indicators-sheet-missing",
      message: "Aba Indicadores não encontrada.",
      severity: "warning",
    });
    return { data: null, diagnostics };
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    defval: null,
  });
  const dates = matrix[0] ?? [];

  const indicators = DEFINITIONS.map((definition) => {
    const rowIndex = matrix.findIndex(
      (row, index) => index > 0 && normalizeText(row?.[0]).includes(definition.sourceKey),
    );
    const row = rowIndex >= 0 ? (matrix[rowIndex] ?? []) : [];
    const values: (number | null)[] = Array(MONTHS.length).fill(null);
    const history: IndicatorPoint[] = [];

    dates.forEach((value, index) => {
      const date = parseCalendarDate(value);
      if (!date || date.year !== 2026) return;

      const isoDate = `${date.year}-${pad(date.month)}-${pad(date.day)}`;
      if (isoDate > todayIso) return;

      const raw = row[index];
      if (raw === null || raw === undefined || raw === "") return;
      if (!Number.isFinite(Number(raw))) return;

      const parsed = Number(raw);
      values[date.month - 1] = parsed;
      history.push({
        date: new Date(date.year, date.month - 1, date.day).toISOString(),
        value: parsed,
      });
    });

    return {
      id: definition.id,
      name: definition.name,
      min: definition.min,
      max: definition.max,
      formula: definition.formula,
      values,
      history,
    } satisfies Indicator;
  }).filter((indicator) => indicator.history.length);

  if (!indicators.length) {
    diagnostics.push({
      code: "indicators-empty",
      message: "Aba Indicadores encontrada, mas sem medições válidas até a data atual.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: [], diagnostics };
  }

  return { data: indicators, diagnostics };
}
