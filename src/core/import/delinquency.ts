import * as XLSX from "xlsx";

import { normalizeText, toNumber } from "@/core/format";
import { MONTHS, type Delinquency, type ParserDiagnostic, type ParserResult } from "@/types";

import { consolidateCreditorRows, type CreditorAliases, type RawCreditorRow } from "./creditors";
import { monthIndexFromValue } from "./dates";
import { findSheet } from "./sheet-matching";

const EXPECTED_SHEETS = ["GERAL 2026", "% de Inadimpencias"] as const;
const MAX_CREDITOR_ROWS_PER_BLOCK = 1_000;

export function parseDelinquency(
  workbook: XLSX.WorkBook,
  aliases?: CreditorAliases,
): ParserResult<Delinquency> {
  const diagnostics: ParserDiagnostic[] = [];
  const sheetName =
    findSheet(workbook.SheetNames, EXPECTED_SHEETS[0]) ??
    findSheet(workbook.SheetNames, EXPECTED_SHEETS[1]);

  if (!sheetName) {
    diagnostics.push({
      code: "delinquency-sheet-missing",
      message: "Aba % de Inadimpencias não encontrada.",
      severity: "warning",
    });
    return { data: null, diagnostics };
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    defval: null,
  });

  const parsed: Delinquency = [];

  for (let r = 0; r < matrix.length - 1; r++) {
    const row = matrix[r] ?? [];

    for (let c = 0; c < row.length; c++) {
      const monthIndex = monthIndexFromValue(row[c]);
      if (monthIndex < 0) continue;

      const next = matrix[r + 1] ?? [];
      if (
        normalizeText(next[c]) !== "credor" ||
        normalizeText(next[c + 1]) !== "depositado" ||
        normalizeText(next[c + 2]) !== "devolvido"
      ) {
        continue;
      }

      const rawCreditors: RawCreditorRow[] = [];
      const blockLimit = Math.min(matrix.length, r + 2 + MAX_CREDITOR_ROWS_PER_BLOCK);
      let reachedBlockEnd = false;

      for (let rr = r + 2; rr < blockLimit; rr++) {
        const name = matrix[rr]?.[c];
        if (!name) {
          if (rawCreditors.length) {
            reachedBlockEnd = true;
            break;
          }
          continue;
        }

        const normalizedName = normalizeText(name);
        if (normalizedName.startsWith("total")) {
          reachedBlockEnd = true;
          break;
        }
        if (normalizedName.startsWith("media")) continue;

        const deposited = toNumber(matrix[rr]?.[c + 1]);
        const returned = toNumber(matrix[rr]?.[c + 2]);
        if (deposited === 0 && returned === 0) continue;

        rawCreditors.push({ name, deposited, returned });
      }

      if (!reachedBlockEnd && blockLimit < matrix.length && matrix[blockLimit]?.[c]) {
        diagnostics.push({
          code: "delinquency-block-too-large",
          message: `O bloco de inadimplência de ${MONTHS[monthIndex]} excede o limite de linhas.`,
          sheet: sheetName,
          severity: "error",
        });
      }

      if (rawCreditors.length) {
        parsed.push({
          month: MONTHS[monthIndex],
          creditors: consolidateCreditorRows(rawCreditors, aliases),
        });
      }
    }
  }

  const byMonth = new Map<string, Delinquency[number]>();
  parsed.forEach((item) => {
    if (!byMonth.has(item.month)) byMonth.set(item.month, item);
  });

  const data = [...byMonth.values()].sort(
    (a, b) => MONTHS.indexOf(a.month) - MONTHS.indexOf(b.month),
  );

  if (!data.length) {
    diagnostics.push({
      code: "delinquency-empty",
      message: "Aba % de Inadimpencias encontrada, mas sem blocos mensais com movimento.",
      sheet: sheetName,
      severity: "error",
    });
  }

  return { data, diagnostics };
}
