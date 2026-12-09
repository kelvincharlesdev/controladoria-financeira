"use client";

import {
  buildDelinquencyView,
  type DelinquencyFilters,
} from "@/state/app-data/delinquency";

import { useActiveMonths, useAppData } from "./app-data";

export function useDelinquencyView(filters: DelinquencyFilters) {
  const data = useAppData();
  const activeMonths = useActiveMonths();

  return buildDelinquencyView(data, activeMonths, filters);
}
