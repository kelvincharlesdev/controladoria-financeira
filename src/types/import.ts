import { z } from "zod";

import { budgetGroupSchema } from "./budget";
import { debtProjectionSchema } from "./debt";
import { delinquencySchema } from "./delinquency";
import { finiteNumberSchema, monthNameSchema } from "./domain-common";
import { expenseGroupSchema } from "./expenses";
import { indicatorSchema } from "./indicators";
import { revenueSchema } from "./revenue";

export const importFileSchema = z.object({
  name: z.string().min(1),
  size: z.number().int().nonnegative(),
  lastModified: z.number().int().nonnegative().optional(),
});

export type ImportFile = z.infer<typeof importFileSchema>;

export const importDiagnosticSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  sheet: z.string().min(1).optional(),
  row: z.number().int().positive().optional(),
});

export type ImportDiagnostic = z.infer<typeof importDiagnosticSchema>;

export const parserDiagnosticSchema = importDiagnosticSchema.extend({
  severity: z.enum(["warning", "error"]),
});

export type ParserDiagnostic = z.infer<typeof parserDiagnosticSchema>;
export type ParserError = ParserDiagnostic & { severity: "error" };

export interface ParserResult<TData> {
  data: TData | null;
  diagnostics: ParserDiagnostic[];
}

export interface WorkbookInput {
  name: string;
  data: ArrayBuffer | Uint8Array;
}

function isCalendarDate(value: string): boolean {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function isTimestamp(value: string): boolean {
  return value.length > 0 && !Number.isNaN(Date.parse(value));
}

function isSafeAliasKey(value: string): boolean {
  return value !== "__proto__" && value !== "constructor" && value !== "prototype";
}

const isoDateSchema = z.string().refine(isCalendarDate);

export const importOptionsSchema = z.object({
  now: z.string().refine(isTimestamp),
  today: isoDateSchema.optional(),
  cutoff: isoDateSchema.optional(),
  creditorAliases: z.record(z.string().refine(isSafeAliasKey), z.string()).optional(),
});

export type ImportOptions = z.infer<typeof importOptionsSchema>;

export const revenueReconciliationSchema = z.object({
  month: monthNameSchema,
  channelsTotal: finiteNumberSchema,
  total: finiteNumberSchema,
  difference: finiteNumberSchema,
});

export type RevenueReconciliation = z.infer<typeof revenueReconciliationSchema>;

export const targetReconciliationSchema = z.object({
  month: monthNameSchema,
  mappedTarget: finiteNumberSchema,
  totalTarget: finiteNumberSchema,
  difference: finiteNumberSchema,
});

export type TargetReconciliation = z.infer<typeof targetReconciliationSchema>;

export const revenueTargetMappingSchema = z.object({
  channel: z.string().min(1),
  sourceRows: z.array(z.string()),
});

export type RevenueTargetMapping = z.infer<typeof revenueTargetMappingSchema>;

export const parsedRevenueSchema = revenueSchema.extend({
  sourceLayout: z.string().min(1),
  reconciliation: z.array(revenueReconciliationSchema),
  targetReconciliation: z.array(targetReconciliationSchema),
  targetMapping: z.array(revenueTargetMappingSchema),
});

export type ParsedRevenue = z.infer<typeof parsedRevenueSchema>;

export const importAuditSchema = z.object({
  expenseSource: z.string().min(1),
  expenseRows: z.number().int().nonnegative(),
  budgetRows: z.number().int().nonnegative(),
  budgetStructure: z.string().min(1),
  revenueMonths: z.array(monthNameSchema),
  revenueChannels: z.array(z.string()),
  indicatorLastDate: z.string().nullable(),
  revenueLayout: z.string().min(1),
});

export type ImportAudit = z.infer<typeof importAuditSchema>;

export const importDataQualitySchema = z.object({
  source: z.array(z.string().min(1)),
  importedAt: z.string().min(1),
  baseCutoffDate: z.string().min(1),
  warnings: z.array(z.string()),
  audit: importAuditSchema,
});

export type ImportDataQuality = z.infer<typeof importDataQualitySchema>;

export const appDataQualitySchema = z.object({
  source: z.array(z.string().min(1)),
  importedAt: z.string().min(1).nullable(),
  baseCutoffDate: z.string().min(1).nullable(),
  warnings: z.array(z.string()),
  audit: importAuditSchema.nullable(),
});

export type AppDataQuality = z.infer<typeof appDataQualitySchema>;

export const parsedImportDataSchema = z.object({
  revenue: parsedRevenueSchema,
  delinquency: delinquencySchema,
  expenseGroups: z.array(expenseGroupSchema),
  budgetGroups: z.array(budgetGroupSchema),
  budgetActualGroups: z.array(expenseGroupSchema),
  indicators: z.array(indicatorSchema),
  debtProjection: debtProjectionSchema.optional(),
});

export type ParsedImportData = z.infer<typeof parsedImportDataSchema>;

export const importedDataSchema = parsedImportDataSchema.extend({
  activeMonths: z.array(monthNameSchema),
  dataQuality: importDataQualitySchema,
});

export type ImportedData = z.infer<typeof importedDataSchema>;

export type ImportResult<TData> =
  | { ok: true; data: TData; warnings: ImportDiagnostic[] }
  | { ok: false; errors: ImportDiagnostic[] };

export type ImportWorkbooksResult = ImportResult<ImportedData>;
