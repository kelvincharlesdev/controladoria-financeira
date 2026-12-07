"use client";

import { buildPricingView } from "@/state/app-data/pricing";

import { useAppData } from "./app-data";

export function usePricingView(start: number, end: number) {
  const data = useAppData();

  return buildPricingView(data.expenseGroups, start, end);
}
