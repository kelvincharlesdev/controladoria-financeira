import { z } from "zod";

import { finiteNumberSchema, monthlyArraySchema } from "./domain-common";

export const budgetGroupSchema = z.object({
  dre: z.string().min(1),
  category: z.string().min(1),
  actual: monthlyArraySchema,
  budget: monthlyArraySchema,
  annualBudget: finiteNumberSchema.optional(),
  share: finiteNumberSchema.optional(),
});

export type BudgetGroup = z.infer<typeof budgetGroupSchema>;
