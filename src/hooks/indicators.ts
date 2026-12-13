"use client";

import { buildIndicatorsView, type IndicatorsFilters } from "@/state/app-data/indicators";

import { useAppData } from "./app-data";

export function useIndicatorsView(filters: IndicatorsFilters) {
  const data = useAppData();

  return buildIndicatorsView(data, filters);
}
