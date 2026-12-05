"use client";

import { useCallback, useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";

import { LEGACY_STORAGE_KEY, STORAGE_KEY } from "@/core/persistence";
import type { AppData } from "@/types";

import { AppDataContext, type AppDataContextValue } from "./context";
import {
  appDataReducer,
  createInitialState,
  hydrateFromStorage,
  persistAppData,
} from "./store";
import { getBrowserStorage, readStorage } from "./storage";

export function AppDataProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [state, dispatch] = useReducer(appDataReducer, undefined, () => createInitialState());

  useEffect(() => {
    const storage = getBrowserStorage();
    const restored = hydrateFromStorage({
      v12: readStorage(storage, STORAGE_KEY),
      v11: readStorage(storage, LEGACY_STORAGE_KEY),
    });

    dispatch({ type: "hydrate", data: restored.data });
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;

    persistAppData(state, getBrowserStorage(), new Date().toISOString());
  }, [state]);

  const replaceData = useCallback((data: AppData) => {
    dispatch({ type: "replaceData", data });
  }, []);

  const resetToSeed = useCallback(() => {
    dispatch({ type: "resetToSeed" });
  }, []);

  const value = useMemo<AppDataContextValue>(
    () => ({
      data: state.data,
      activeMonths: state.activeMonths,
      hydrated: state.hydrated,
      replaceData,
      resetToSeed,
    }),
    [state, replaceData, resetToSeed],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
