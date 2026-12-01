import { z } from "zod";

import {
  nullableFiniteNumberSchema,
  nullableMonthlyArraySchema,
} from "./domain-common";

export const indicatorPointSchema = z.object({
  date: z.string().min(1),
  value: nullableFiniteNumberSchema,
});

export const indicatorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  min: nullableFiniteNumberSchema,
  max: nullableFiniteNumberSchema,
  formula: z.string(),
  values: nullableMonthlyArraySchema,
  history: z.array(indicatorPointSchema),
});

export type IndicatorPoint = z.infer<typeof indicatorPointSchema>;
export type Indicator = z.infer<typeof indicatorSchema>;
