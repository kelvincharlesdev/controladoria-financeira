"use client";

import { buildRevenueExpensesView } from "@/state/app-data/revenue-expenses";

import { useActiveMonths, useAppData } from "./app-data";

export function useRevenueExpensesView(filters: {
  start: number | null;
  end: number | null;
  dre: string;
}) {
  const data = useAppData();
  const activeMonths = useActiveMonths();

  return buildRevenueExpensesView(data, activeMonths, filters);
}
