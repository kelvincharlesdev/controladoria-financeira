import { z } from "zod";

import { monthlyArraySchema } from "./domain-common";

export const expenseGroupSchema = z.object({
  dre: z.string().min(1),
  category: z.string().min(1),
  actual: monthlyArraySchema,
});

export type ExpenseGroup = z.infer<typeof expenseGroupSchema>;
