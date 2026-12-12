"use client";

import { buildBudgetView, type BudgetFilters } from "@/state/app-data/budget";

import { useActiveMonths, useAppData } from "./app-data";

export function useBudgetView(filters: BudgetFilters) {
  const data = useAppData();
  const activeMonths = useActiveMonths();

  return buildBudgetView(data, activeMonths, filters);
}
