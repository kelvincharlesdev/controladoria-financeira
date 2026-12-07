import { importWorkbooks } from "@/core/import";
import {
  appDataSchema,
  type AppData,
  type ImportDiagnostic,
  type ImportOptions,
  type ImportedData,
  type MonthName,
  type WorkbookInput,
} from "@/types";

export type ImportAppDataResult =
  | {
      ok: true;
      data: AppData;
      activeMonths: MonthName[];
      warnings: ImportDiagnostic[];
    }
  | { ok: false; errors: ImportDiagnostic[] };

const CONTRACT_ERROR: ImportDiagnostic = {
  code: "import-app-data-contract",
  message: "Os dados importados não puderam ser preparados para o painel.",
};

export function localIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function buildImportOptions(now: Date = new Date()): ImportOptions {
  return { now: now.toISOString(), today: localIsoDate(now) };
}

export function toAppData(imported: ImportedData): AppData | null {
  const parsed = appDataSchema.safeParse({
    revenue: imported.revenue,
    delinquency: imported.delinquency,
    expenseGroups: imported.expenseGroups,
    budgetGroups: imported.budgetGroups,
    indicators: imported.indicators,
    dataQuality: imported.dataQuality,
    debtProjection: imported.debtProjection,
  });

  return parsed.success ? parsed.data : null;
}

export function importAppData(
  inputs: readonly WorkbookInput[],
  options: ImportOptions,
): ImportAppDataResult {
  const result = importWorkbooks(inputs, options);

  if (!result.ok) {
    return { ok: false, errors: result.errors };
  }

  const data = toAppData(result.data);

  if (!data) {
    return { ok: false, errors: [CONTRACT_ERROR] };
  }

  return {
    ok: true,
    data,
    activeMonths: result.data.activeMonths,
    warnings: result.warnings,
  };
}
