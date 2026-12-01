import { z } from "zod";

import { finiteNumberSchema, monthNameSchema } from "./domain-common";

export const delinquencyCreditorSchema = z.object({
  name: z.string().min(1),
  deposited: finiteNumberSchema,
  returned: finiteNumberSchema,
});

export const delinquencyMonthSchema = z.object({
  month: monthNameSchema,
  creditors: z.array(delinquencyCreditorSchema),
});

export const delinquencySchema = z.array(delinquencyMonthSchema);

export type DelinquencyCreditor = z.infer<typeof delinquencyCreditorSchema>;
export type DelinquencyMonth = z.infer<typeof delinquencyMonthSchema>;
export type Delinquency = z.infer<typeof delinquencySchema>;
