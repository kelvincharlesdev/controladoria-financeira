"use client";

import { buildHomeView } from "@/state/app-data/home";

import { useAppData } from "./app-data";

export function useHomeView(start: number, end: number) {
  const data = useAppData();

  return buildHomeView(data, start, end);
}
