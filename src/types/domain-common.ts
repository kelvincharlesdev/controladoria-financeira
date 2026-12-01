import { z } from "zod";

import { MONTHS } from "./months";

export const finiteNumberSchema = z.number().finite();

export const monthNameSchema = z.enum(MONTHS);

export const monthlyArraySchema = z.array(finiteNumberSchema).length(MONTHS.length);

export const nullableMonthlyArraySchema = z
  .array(finiteNumberSchema.nullable())
  .length(MONTHS.length);

export const nullableFiniteNumberSchema = finiteNumberSchema.nullable();
