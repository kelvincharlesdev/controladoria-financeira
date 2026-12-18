import { EMPTY_APP_DATA, isEmptyAppData } from "@/core/empty-data";
import { recalculateActiveMonths } from "@/core/import/active-months";
import { STORAGE_KEY, encodeEnvelope, restoreAppData } from "@/core/persistence";
import type { AppData, MonthName } from "@/types";

import { writeStorage, type StorageLike } from "./storage";

export interface AppDataState {
  data: AppData;
  activeMonths: MonthName[];
  hydrated: boolean;
}

export type AppDataAction =
  { type: "hydrate"; data: AppData } | { type: "replaceData"; data: AppData };

export function deriveActiveMonths(data: AppData): MonthName[] {
  return recalculateActiveMonths({
    expenseGroups: data.expenseGroups,
    revenue: data.revenue,
  });
}

export function createInitialState(data: AppData = EMPTY_APP_DATA): AppDataState {
  return {
    data,
    activeMonths: deriveActiveMonths(data),
    hydrated: false,
  };
}

export function appDataReducer(state: AppDataState, action: AppDataAction): AppDataState {
  switch (action.type) {
    case "hydrate":
      return {
        data: action.data,
        activeMonths: deriveActiveMonths(action.data),
        hydrated: true,
      };
    case "replaceData":
      return {
        ...state,
        data: action.data,
        activeMonths: deriveActiveMonths(action.data),
      };
    default:
      return state;
  }
}

export interface HydrateInput {
  v12?: string | null;
  v11?: string | null;
}

export function hydrateFromStorage({ v12, v11 }: HydrateInput): AppDataState {
  const restored = restoreAppData({ v12, v11 });

  return {
    data: restored.data,
    activeMonths: deriveActiveMonths(restored.data),
    hydrated: true,
  };
}

export function persistAppData(
  state: AppDataState,
  storage: StorageLike | null,
  savedAt: string,
): boolean {
  if (!state.hydrated) return false;
  if (isEmptyAppData(state.data)) return true;

  return writeStorage(storage, STORAGE_KEY, encodeEnvelope(state.data, savedAt));
}
