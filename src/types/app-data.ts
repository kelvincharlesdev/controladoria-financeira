import { z } from "zod";

import { budgetGroupSchema } from "./budget";
import { debtProjectionSchema } from "./debt";
import { delinquencySchema } from "./delinquency";
import { expenseGroupSchema } from "./expenses";
import { importDataQualitySchema } from "./import";
import { indicatorSchema } from "./indicators";
import { revenueSchema } from "./revenue";

export const appDataSchema = z.object({
  revenue: revenueSchema,
  delinquency: delinquencySchema,
  expenseGroups: z.array(expenseGroupSchema),
  budgetGroups: z.array(budgetGroupSchema),
  indicators: z.array(indicatorSchema),
  dataQuality: importDataQualitySchema,
  debtProjection: debtProjectionSchema.optional(),
});

export type AppData = z.infer<typeof appDataSchema>;
