"use client";

import { buildDebtView } from "@/state/app-data/debt";

import { useAppData } from "./app-data";

export function useDebtView() {
  const data = useAppData();

  return buildDebtView(data);
}
