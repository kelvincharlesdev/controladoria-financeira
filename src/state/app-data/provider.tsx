"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ReactNode } from "react";

import { isEmptyAppData } from "@/core/empty-data";
import { LEGACY_STORAGE_KEY, STORAGE_KEY } from "@/core/persistence";
import type { AppData } from "@/types";

import { AppDataContext, type AppDataContextValue } from "./context";
import { persistenceWarningTransition } from "./persistence-warning-state";
import { appDataReducer, createInitialState, hydrateFromStorage, persistAppData } from "./store";
import { getBrowserStorage, readStorage } from "./storage";

export function AppDataProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [state, dispatch] = useReducer(appDataReducer, undefined, () => createInitialState());
  const [persistenceWarning, setPersistenceWarning] = useState(false);
  const warnedRef = useRef(false);

  useEffect(() => {
    const storage = getBrowserStorage();
    const restored = hydrateFromStorage({
      v12: readStorage(storage, STORAGE_KEY),
      v11: readStorage(storage, LEGACY_STORAGE_KEY),
    });

    dispatch({ type: "hydrate", data: restored.data });
  }, []);

  useEffect(() => {
    if (!state.hydrated || isEmptyAppData(state.data)) return;

    const persisted = persistAppData(state, getBrowserStorage(), new Date().toISOString());
    const transition = persistenceWarningTransition(persisted, warnedRef.current);
    warnedRef.current = transition.warned;

    if (transition.show) setPersistenceWarning(true);
  }, [state]);

  const replaceData = useCallback((data: AppData) => {
    dispatch({ type: "replaceData", data });
  }, []);

  const dismissPersistenceWarning = useCallback(() => {
    setPersistenceWarning(false);
  }, []);

  const value = useMemo<AppDataContextValue>(
    () => ({
      data: state.data,
      activeMonths: state.activeMonths,
      hydrated: state.hydrated,
      isEmptyData: isEmptyAppData(state.data),
      persistenceWarning,
      replaceData,
      dismissPersistenceWarning,
    }),
    [state, persistenceWarning, replaceData, dismissPersistenceWarning],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
