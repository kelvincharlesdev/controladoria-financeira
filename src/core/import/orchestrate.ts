import * as XLSX from "xlsx";

import {
  importedDataSchema,
  importOptionsSchema,
  type ImportDiagnostic,
  type ImportOptions,
  type ImportWorkbooksResult,
  type ParsedImportData,
  type ParserDiagnostic,
  type WorkbookInput,
} from "@/types";

import { recalculateActiveMonths } from "./active-months";
import { parseDebt } from "./debt";
import { parseDelinquency } from "./delinquency";
import { parseBudgets, parseExpenses, reconcileBudgetGroups } from "./expenses";
import { parseIndicators } from "./indicators";
import { parseRevenue } from "./revenue";
import { buildImportConsistencyWarnings, validateParsedData } from "./validate";

const MAX_INPUTS = 10;
const MAX_WORKBOOK_BYTES = 50 * 1024 * 1024;
const MAX_SHEETS = 50;
const MAX_ROWS_PER_SHEET = 100_000;
const MAX_COLUMNS_PER_SHEET = 1_000;
const MAX_CELLS_PER_SHEET = 2_000_000;

function toImportDiagnostic(diagnostic: ParserDiagnostic): ImportDiagnostic {
  return {
    code: diagnostic.code,
    message: diagnostic.message,
    sheet: diagnostic.sheet,
    row: diagnostic.row,
  };
}

function dedupeByMessage(diagnostics: readonly ImportDiagnostic[]): ImportDiagnostic[] {
  const seen = new Set<string>();

  return diagnostics.filter((diagnostic) => {
    if (seen.has(diagnostic.message)) return false;
    seen.add(diagnostic.message);
    return true;
  });
}

function missingEntitySatisfied(code: string, merged: Partial<ParsedImportData>): boolean {
  switch (code) {
    case "delinquency-sheet-missing":
      return Boolean(merged.delinquency?.length);
    case "expenses-sheet-missing":
      return Boolean(merged.expenseGroups?.length);
    case "budget-sheet-missing":
      return Boolean(merged.budgetGroups?.length);
    case "indicators-sheet-missing":
      return Boolean(merged.indicators?.length);
    case "revenue-sheet-missing":
      return Boolean(merged.revenue);
    case "debt-sheet-missing":
      return Boolean(merged.debtProjection);
    default:
      return false;
  }
}

function stripControlCharacters(value: string): string {
  let result = "";

  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code >= 0x20 && code !== 0x7f) result += character;
  }

  return result;
}

function basename(name: string): string {
  return stripControlCharacters(name.split(/[\\/]/).pop() ?? "").trim() || "planilha";
}

function resolveCutoff(inputs: readonly WorkbookInput[], options: ImportOptions): string {
  if (options.cutoff) return options.cutoff;

  const candidates = inputs
    .map((input) => {
      const match = input.name.match(/(20\d{2})(\d{2})(\d{2})/);
      if (!match) return null;

      const [, year, month, day] = match;
      const yearNumber = Number(year);
      const monthNumber = Number(month);
      const dayNumber = Number(day);
      const date = new Date(Date.UTC(yearNumber, monthNumber - 1, dayNumber));

      if (
        date.getUTCFullYear() !== yearNumber ||
        date.getUTCMonth() !== monthNumber - 1 ||
        date.getUTCDate() !== dayNumber
      ) {
        return null;
      }

      return `${year}-${month}-${day}`;
    })
    .filter((date): date is string => Boolean(date));

  return candidates.length ? [...candidates].sort().at(-1)! : options.now.slice(0, 10);
}

function workbookWithinLimits(workbook: XLSX.WorkBook): boolean {
  return workbook.SheetNames.every((sheetName) => {
    const ref = workbook.Sheets[sheetName]?.["!ref"];
    if (!ref) return true;

    const range = XLSX.utils.decode_range(ref);
    const rows = range.e.r - range.s.r + 1;
    const columns = range.e.c - range.s.c + 1;

    return (
      rows <= MAX_ROWS_PER_SHEET &&
      columns <= MAX_COLUMNS_PER_SHEET &&
      rows * columns <= MAX_CELLS_PER_SHEET
    );
  });
}

function workbookHasCells(workbook: XLSX.WorkBook): boolean {
  return workbook.SheetNames.some((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const ref = sheet?.["!ref"];
    if (!ref) return false;

    const range = XLSX.utils.decode_range(ref);
    for (let row = range.s.r; row <= range.e.r; row += 1) {
      for (let column = range.s.c; column <= range.e.c; column += 1) {
        const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })];
        if (cell && cell.t !== "z" && cell.v !== "" && cell.v !== null && cell.v !== undefined) {
          return true;
        }
      }
    }

    return false;
  });
}

export function importWorkbooks(
  inputs: readonly WorkbookInput[],
  options: ImportOptions,
): ImportWorkbooksResult {
  const optionsResult = importOptionsSchema.safeParse(options);
  if (!optionsResult.success) {
    return {
      ok: false,
      errors: [
        {
          code: "invalid-options",
          message: "As opções de importação são inválidas.",
        },
      ],
    };
  }

  if (!inputs.length) {
    return {
      ok: false,
      errors: [{ code: "no-inputs", message: "Nenhuma planilha foi informada." }],
    };
  }

  if (inputs.length > MAX_INPUTS) {
    return {
      ok: false,
      errors: [
        {
          code: "too-many-inputs",
          message: `Informe no máximo ${MAX_INPUTS} planilhas por importação.`,
        },
      ],
    };
  }

  const today = options.today ?? options.now.slice(0, 10);
  const merged: Partial<ParsedImportData> = {};
  const diagnostics: ParserDiagnostic[] = [];

  inputs.forEach((input) => {
    const name = basename(input.name);

    if (input.data.byteLength > MAX_WORKBOOK_BYTES) {
      diagnostics.push({
        code: "workbook-too-large",
        message: `A planilha ${name} excede o tamanho máximo permitido.`,
        severity: "error",
      });
      return;
    }

    try {
      const workbook = XLSX.read(input.data, {
        type: "array",
        cellDates: true,
        cellHTML: false,
        cellFormula: false,
      });

      if (!workbook.SheetNames.length) {
        diagnostics.push({
          code: "workbook-unreadable",
          message: `Não foi possível ler a planilha ${name}.`,
          severity: "error",
        });
        return;
      }

      if (workbook.SheetNames.length > MAX_SHEETS) {
        diagnostics.push({
          code: "workbook-too-many-sheets",
          message: `A planilha ${name} excede o número máximo de abas.`,
          severity: "error",
        });
        return;
      }

      if (!workbookWithinLimits(workbook)) {
        diagnostics.push({
          code: "workbook-too-large",
          message: `A planilha ${name} excede os limites de células.`,
          severity: "error",
        });
        return;
      }

      if (!workbookHasCells(workbook)) {
        diagnostics.push({
          code: "workbook-unreadable",
          message: `Não foi possível ler a planilha ${name}.`,
          severity: "error",
        });
        return;
      }

      const delinquency = parseDelinquency(workbook, options.creditorAliases);
      const expenses = parseExpenses(workbook);
      const budgets = parseBudgets(workbook);
      const indicators = parseIndicators(workbook, today);
      const revenue = parseRevenue(workbook);
      const debt = parseDebt(workbook);

      [delinquency, expenses, budgets, indicators, revenue, debt].forEach((result) => {
        diagnostics.push(...result.diagnostics);
      });

      const overwritten: string[] = [];

      if (delinquency.data?.length) {
        if (merged.delinquency) overwritten.push("inadimplência");
        merged.delinquency = delinquency.data;
      }
      if (expenses.data) {
        if (merged.expenseGroups) overwritten.push("despesas");
        merged.expenseGroups = expenses.data.expenseGroups;
        merged.budgetActualGroups = expenses.data.budgetActualGroups;
      }
      if (budgets.data?.length) {
        if (merged.budgetGroups) overwritten.push("orçamento");
        merged.budgetGroups = budgets.data;
      }
      if (indicators.data?.length) {
        if (merged.indicators) overwritten.push("indicadores");
        merged.indicators = indicators.data;
      }
      if (revenue.data) {
        if (merged.revenue) overwritten.push("faturamento");
        merged.revenue = revenue.data;
      }
      if (debt.data) {
        if (merged.debtProjection) overwritten.push("endividamento");
        merged.debtProjection = debt.data;
      }

      if (overwritten.length) {
        diagnostics.push({
          code: "duplicate-source",
          message: `A planilha ${name} substituiu dados de ${overwritten.join(", ")} de uma planilha anterior.`,
          severity: "warning",
        });
      }
    } catch {
      diagnostics.push({
        code: "workbook-unreadable",
        message: `Não foi possível ler a planilha ${name}.`,
        severity: "error",
      });
    }
  });

  const parseErrors = diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  if (parseErrors.length) {
    return { ok: false, errors: parseErrors.map(toImportDiagnostic) };
  }

  const budgetRows = merged.budgetGroups?.length ?? 0;

  if (merged.budgetGroups?.length) {
    merged.budgetGroups = reconcileBudgetGroups(
      merged.budgetGroups,
      merged.budgetActualGroups ?? [],
    );
  }

  const validationErrors = validateParsedData(merged);
  if (validationErrors.length) {
    return { ok: false, errors: validationErrors };
  }

  const consistencyWarnings = buildImportConsistencyWarnings(merged);
  const warningDiagnostics = diagnostics
    .filter(
      (diagnostic) =>
        diagnostic.severity === "warning" && !missingEntitySatisfied(diagnostic.code, merged),
    )
    .map(toImportDiagnostic);
  const consistencyDiagnostics: ImportDiagnostic[] = consistencyWarnings.map((message) => ({
    code: "consistency-warning",
    message,
  }));
  const warnings = dedupeByMessage([...warningDiagnostics, ...consistencyDiagnostics]);

  const indicatorLastDate =
    (merged.indicators ?? [])
      .flatMap((indicator) => indicator.history ?? [])
      .map((point) => String(point.date ?? "").slice(0, 10))
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;

  const data = {
    ...merged,
    activeMonths: recalculateActiveMonths(merged),
    dataQuality: {
      source: inputs.map((input) => basename(input.name)),
      importedAt: options.now,
      baseCutoffDate: resolveCutoff(inputs, options),
      warnings: warnings.map((warning) => warning.message),
      audit: {
        expenseSource: "Soma por categoria · reconstrução por categoria (linha Total ignorada)",
        expenseRows: merged.expenseGroups?.length ?? 0,
        budgetRows,
        budgetStructure: "Grupo Omie",
        revenueMonths: merged.revenue?.months ?? [],
        revenueChannels: (merged.revenue?.channels ?? []).map((channel) => channel.channel),
        indicatorLastDate,
        revenueLayout: merged.revenue?.sourceLayout ?? "não identificado",
      },
    },
  };

  const parsed = importedDataSchema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      errors: [
        {
          code: "import-contract",
          message: "Os dados importados não atendem ao contrato esperado.",
        },
      ],
    };
  }

  return { ok: true, data: parsed.data, warnings };
}
