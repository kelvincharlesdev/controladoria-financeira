import * as XLSX from "xlsx";

import { normalizeText, sum, toNumber } from "@/core/format";
import type { DebtProjection, ParserDiagnostic, ParserResult } from "@/types";

import { findSheet } from "./sheet-matching";

function parseDebtDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;

  if (typeof value === "number" && value > 30000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed?.y && parsed?.m) {
      return new Date(parsed.y, parsed.m - 1, 1);
    }
    return null;
  }

  if (value) {
    const match = String(value).match(/^(\d{1,2})[/-](\d{4})$/);
    if (match) {
      const month = Number(match[1]);
      if (month < 1 || month > 12) return null;
      return new Date(Number(match[2]), month - 1, 1);
    }

    const parsed = new Date(value as string | number);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return null;
}

export function parseDebt(workbook: XLSX.WorkBook): ParserResult<DebtProjection> {
  const diagnostics: ParserDiagnostic[] = [];
  const sheetName = findSheet(workbook.SheetNames, "Gestão de Endividamento");

  if (!sheetName) {
    diagnostics.push({
      code: "debt-sheet-missing",
      message: "Aba Gestão de Endividamento não encontrada.",
      severity: "warning",
    });
    return { data: null, diagnostics };
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    defval: null,
  });

  if (!matrix.length) {
    diagnostics.push({
      code: "debt-empty",
      message: "Nenhum mês válido encontrado na aba Gestão de Endividamento.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  const headerIndex = matrix.findIndex(
    (row) => normalizeText(row?.[1]).includes("santander") && (row?.length ?? 0) >= 3,
  );

  if (headerIndex < 0) {
    diagnostics.push({
      code: "debt-header-missing",
      message: "Cabeçalho da aba Gestão de Endividamento não identificado.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  const header = matrix[headerIndex] ?? [];
  const totalCol = header.findIndex(
    (value, index) => index > 0 && normalizeText(value).includes("total"),
  );

  if (totalCol <= 1) {
    diagnostics.push({
      code: "debt-total-column-missing",
      message: "Coluna de total não identificada na aba Gestão de Endividamento.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  const institutions = header.slice(1, totalCol).map((value) => String(value || "").trim());

  if (institutions.some((name) => !name)) {
    diagnostics.push({
      code: "debt-institution-missing",
      message: "Existem instituições sem identificação na planilha.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  const months: DebtProjection["months"] = [];

  for (let r = headerIndex + 1; r < matrix.length; r++) {
    const row = matrix[r] ?? [];
    const date = parseDebtDate(row[0]);
    if (!date || Number.isNaN(date.getTime())) continue;

    const values = institutions.map((_, index) => toNumber(row[index + 1]));
    const total = toNumber(row[totalCol]);
    const calculatedTotal = sum(values);

    if (Math.abs(total - calculatedTotal) > 1) {
      diagnostics.push({
        code: "debt-total-mismatch",
        message: `O total informado para ${date.toLocaleDateString("pt-BR", {
          month: "long",
          year: "numeric",
        })} não confere com a soma das parcelas.`,
        sheet: sheetName,
        row: r + 1,
        severity: "error",
      });
      return { data: null, diagnostics };
    }

    months.push({
      month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      values,
      total,
    });
  }

  if (!months.length) {
    diagnostics.push({
      code: "debt-empty",
      message: "Nenhum mês válido encontrado na aba Gestão de Endividamento.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  return {
    data: {
      institutions,
      months: months.sort((a, b) => a.month.localeCompare(b.month)),
    },
    diagnostics,
  };
}
