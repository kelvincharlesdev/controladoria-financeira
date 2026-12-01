import { z } from "zod";

import { finiteNumberSchema } from "./domain-common";

export const debtMonthSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  values: z.array(finiteNumberSchema),
  total: finiteNumberSchema,
});

export const debtProjectionSchema = z.object({
  institutions: z.array(z.string().min(1)),
  months: z.array(debtMonthSchema),
});

export type DebtMonth = z.infer<typeof debtMonthSchema>;
export type DebtProjection = z.infer<typeof debtProjectionSchema>;
