import type { ReactNode } from "react";

import { recalculateActiveMonths } from "@/core/import/active-months";
import type { AppData } from "@/types";
import { AppDataContext } from "@/state/app-data/context";

import { DEMO_DATA } from "../fixtures/synthetic-data";

export interface TestAppProviderProps {
  children: ReactNode;
  data?: AppData;
}

export function TestAppProvider({ children, data = DEMO_DATA }: TestAppProviderProps) {
  const activeMonths = recalculateActiveMonths({
    expenseGroups: data.expenseGroups,
    revenue: data.revenue,
  });

  return (
    <AppDataContext.Provider
      value={{
        data,
        activeMonths,
        hydrated: true,
        isEmptyData: false,
        persistenceWarning: false,
        replaceData: () => {},
        dismissPersistenceWarning: () => {},
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}
