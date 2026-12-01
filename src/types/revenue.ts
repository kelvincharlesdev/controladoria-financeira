import { z } from "zod";

import { finiteNumberSchema, monthNameSchema } from "./domain-common";

export const revenueMonthSchema = z.object({
  month: monthNameSchema,
  revenue: finiteNumberSchema,
  target: finiteNumberSchema.nullable(),
});

export const revenueChannelSchema = z.object({
  channel: z.string().min(1),
  months: z.array(revenueMonthSchema),
});

export const revenueSchema = z.object({
  months: z.array(monthNameSchema),
  channels: z.array(revenueChannelSchema),
  totals: z.array(revenueMonthSchema),
  hasTargets: z.boolean().optional(),
});

export type RevenueMonth = z.infer<typeof revenueMonthSchema>;
export type RevenueChannel = z.infer<typeof revenueChannelSchema>;
export type Revenue = z.infer<typeof revenueSchema>;
