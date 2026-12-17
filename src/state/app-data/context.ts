"use client";

import { createContext } from "react";

import type { AppData, MonthName } from "@/types";

export interface AppDataContextValue {
  data: AppData;
  activeMonths: MonthName[];
  hydrated: boolean;
  persistenceWarning: boolean;
  replaceData: (data: AppData) => void;
  resetToSeed: () => void;
  dismissPersistenceWarning: () => void;
}

export const AppDataContext = createContext<AppDataContextValue | null>(null);
