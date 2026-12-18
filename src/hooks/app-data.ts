"use client";

import { useContext } from "react";

import { AppDataContext, type AppDataContextValue } from "@/state/app-data/context";

function useAppDataContext(): AppDataContextValue {
  const context = useContext(AppDataContext);

  if (!context) {
    throw new Error("App data hooks must be used within AppDataProvider.");
  }

  return context;
}

export function useAppData() {
  return useAppDataContext().data;
}

export function useActiveMonths() {
  return useAppDataContext().activeMonths;
}

export function useDataQuality() {
  return useAppDataContext().data.dataQuality;
}

export function useAppDataHydrated() {
  return useAppDataContext().hydrated;
}

export function useIsEmptyData() {
  return useAppDataContext().isEmptyData;
}

export function useAppActions() {
  const context = useAppDataContext();

  return {
    replaceData: context.replaceData,
  };
}

export function usePersistenceWarning() {
  const context = useAppDataContext();

  return {
    warning: context.persistenceWarning,
    dismiss: context.dismissPersistenceWarning,
  };
}
