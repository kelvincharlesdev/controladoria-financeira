import { z } from "zod";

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

export type ImportResult<TData> =
  | { ok: true; data: TData; warnings: ImportDiagnostic[] }
  | { ok: false; errors: ImportDiagnostic[] };
