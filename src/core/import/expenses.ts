import * as XLSX from "xlsx";

import { isManagerialExpenseCategory } from "@/core/domain";
import { formatCurrencyDetailed, normalizeText, toNumber } from "@/core/format";
import {
  MONTHS,
  type BudgetGroup,
  type ExpenseGroup,
  type ParserDiagnostic,
  type ParserResult,
} from "@/types";

import { detectMonthColumns } from "./dates";
import { findSheet } from "./sheet-matching";

export interface ParsedExpenses {
  expenseGroups: ExpenseGroup[];
  budgetActualGroups: ExpenseGroup[];
}

export function normalizeCategory(value: unknown): string {
  return normalizeText(value).replace(/\s+/g, " ");
}

export function isValidCategoryLabel(value: unknown): boolean {
  if (typeof value !== "string") return false;

  const label = value.trim();
  if (!label || !/[A-Za-zÀ-ÿ]/.test(label)) return false;

  const normalized = normalizeText(label);
  if (!normalized || normalized === "dre" || normalized === "categoria") {
    return false;
  }
  if (normalized.startsWith("total")) return false;

  return true;
}

export function budgetCategoryKey(value: unknown): string {
  const key = normalizeCategory(value)
    .replace(/[()*]/g, " ")
    .replace(/[/+-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (key === "despesa com viagens") return "viagem";
  if (key === "pro labore diversos") return "pro labore holding";

  return key;
}

function matrixFor(workbook: XLSX.WorkBook, sheetName: string): unknown[][] {
  return XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    defval: null,
  });
}

function zeroMonths(): number[] {
  return Array(MONTHS.length).fill(0);
}

export function reconcileBudgetGroups(
  budgetGroups: readonly BudgetGroup[],
  actualGroups: readonly ExpenseGroup[],
): BudgetGroup[] {
  const actualMap = new Map(
    actualGroups.map((group) => [budgetCategoryKey(group.category), group]),
  );
  const matched = new Set<string>();

  const reconciled = budgetGroups.map((group) => {
    const key = budgetCategoryKey(group.category);
    const actualGroup = actualMap.get(key);
    if (actualGroup) matched.add(key);

    return {
      ...group,
      actual: actualGroup?.actual ?? zeroMonths(),
    };
  });

  actualGroups.forEach((actualGroup) => {
    const key = budgetCategoryKey(actualGroup.category);
    if (
      matched.has(key) ||
      budgetGroups.some((group) => budgetCategoryKey(group.category) === key)
    ) {
      return;
    }

    const hasActualMovement = (actualGroup.actual || []).some(
      (value) => Math.abs(Number(value) || 0) > 0,
    );
    if (!hasActualMovement) return;

    reconciled.push({
      dre: actualGroup.dre || actualGroup.category,
      category: actualGroup.category,
      actual: actualGroup.actual ?? zeroMonths(),
      budget: zeroMonths(),
      annualBudget: 0,
      share: 0,
    });
  });

  return reconciled;
}

export function parseExpenses(workbook: XLSX.WorkBook): ParserResult<ParsedExpenses> {
  const diagnostics: ParserDiagnostic[] = [];
  const sheetName = findSheet(workbook.SheetNames, "Soma por categoria");

  if (!sheetName) {
    diagnostics.push({
      code: "expenses-sheet-missing",
      message: "Aba Soma por categoria não encontrada.",
      severity: "warning",
    });
    return { data: null, diagnostics };
  }

  const matrix = matrixFor(workbook, sheetName);
  const header = matrix[0] ?? [];
  const groupCol = header.findIndex((value) => {
    const key = normalizeText(value);
    return key === "grupos" || key === "grupo";
  });
  const categoryCol = header.findIndex((value) => {
    const key = normalizeText(value);
    return key === "categorias" || key === "categoria";
  });
  const monthCols = detectMonthColumns(header);

  const expenseGroups: ExpenseGroup[] = [];
  let currentGroup = "";
  let rejectedLabels = 0;

  if (categoryCol >= 0 && monthCols.length) {
    for (let r = 1; r < matrix.length; r++) {
      const rawGroup = groupCol >= 0 ? matrix[r]?.[groupCol] : null;
      if (rawGroup && !normalizeText(rawGroup).startsWith("total")) {
        currentGroup = String(rawGroup).trim();
      }

      const category = matrix[r]?.[categoryCol];
      if (!category || normalizeText(category).startsWith("total")) continue;
      if (!isValidCategoryLabel(category)) {
        rejectedLabels++;
        continue;
      }

      const actual = zeroMonths();
      monthCols.forEach(({ index, monthIndex }) => {
        actual[monthIndex] = Math.abs(toNumber(matrix[r]?.[index]));
      });

      expenseGroups.push({
        dre: currentGroup || "Sem grupo Omie",
        category: String(category).trim(),
        actual,
      });
    }
  }

  if (rejectedLabels) {
    diagnostics.push({
      code: "expenses-invalid-labels",
      message: `Soma por categoria: ${rejectedLabels} linha(s) inválida(s) foram descartadas.`,
      sheet: sheetName,
      severity: "warning",
    });
  }

  if (!expenseGroups.length) {
    diagnostics.push({
      code: "expenses-empty",
      message: "Aba Soma por categoria encontrada, mas sem categorias válidas.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  const groupMap = new Map<string, number[]>();
  expenseGroups.forEach((item) => {
    if (!groupMap.has(item.dre)) groupMap.set(item.dre, zeroMonths());
    const actual = groupMap.get(item.dre)!;
    item.actual.forEach((value, index) => {
      actual[index] += Number(value || 0);
    });
  });

  const budgetActualGroups: ExpenseGroup[] = [...groupMap.entries()].map(([group, actual]) => ({
    dre: group,
    category: group,
    actual,
  }));

  const sourceTotalRow = matrix.find((row, index) => {
    if (index <= 0) return false;

    const category = row?.[categoryCol];
    const normalizedCategory = normalizeText(category);
    const isTotalRow = !category || normalizedCategory.startsWith("total");

    return (
      isTotalRow &&
      monthCols.some(({ index: monthColumn }) => Math.abs(toNumber(row?.[monthColumn])) > 0)
    );
  });

  if (sourceTotalRow) {
    monthCols.forEach(({ index, monthIndex, month }) => {
      const informed = Math.abs(toNumber(sourceTotalRow?.[index]));
      if (!informed) return;

      const reconstructed = expenseGroups
        .filter(isManagerialExpenseCategory)
        .reduce((total, item) => total + Number(item.actual?.[monthIndex] || 0), 0);
      const difference = informed - reconstructed;

      if (Math.abs(difference) > 1) {
        diagnostics.push({
          code: "expenses-total-mismatch",
          message: `Despesa ${month}: a linha total da planilha (${formatCurrencyDetailed(
            informed,
          )}) difere do total gerencial reconstruído pelas categorias (${formatCurrencyDetailed(
            reconstructed,
          )}) em ${formatCurrencyDetailed(
            Math.abs(difference),
          )}. O dashboard ignorou a linha total e usou as categorias.`,
          sheet: sheetName,
          severity: "warning",
        });
      }
    });
  }

  return {
    data: { expenseGroups, budgetActualGroups },
    diagnostics,
  };
}

export function parseBudgets(workbook: XLSX.WorkBook): ParserResult<BudgetGroup[]> {
  const diagnostics: ParserDiagnostic[] = [];
  const sheetName = findSheet(workbook.SheetNames, "Orçamentos");

  if (!sheetName) {
    diagnostics.push({
      code: "budget-sheet-missing",
      message: "Aba Orçamentos não encontrada.",
      severity: "warning",
    });
    return { data: null, diagnostics };
  }

  const matrix = matrixFor(workbook, sheetName);
  const monthCols = detectMonthColumns(matrix[0] ?? []);
  const groups: BudgetGroup[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const category = matrix[r]?.[0];
    if (!isValidCategoryLabel(category)) continue;

    const budget = zeroMonths();
    monthCols.forEach(({ index, monthIndex }) => {
      budget[monthIndex] = Math.abs(toNumber(matrix[r]?.[index]));
    });

    groups.push({
      dre: String(category).trim(),
      category: String(category).trim(),
      actual: zeroMonths(),
      budget,
      annualBudget: toNumber(matrix[r]?.[13]),
      share: 0,
    });
  }

  if (!groups.length) {
    diagnostics.push({
      code: "budget-empty",
      message: "Aba Orçamentos encontrada, mas sem categorias válidas.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  return { data: groups, diagnostics };
}
