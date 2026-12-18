"use client";

import { useEffect, useRef, useState } from "react";

import { AppNav } from "@/components/app-nav";
import { BaseSummary } from "@/components/base-summary";
import { EmptyState } from "@/components/empty-state";
import { ErrorBoundary } from "@/components/error-boundary";
import { PersistenceWarning } from "@/components/persistence-warning";
import { Toast } from "@/components/toast";
import { TopBar } from "@/components/top-bar";
import { BudgetPage } from "@/containers/budget-page";
import { DebtPage } from "@/containers/debt-page";
import { DelinquencyPage } from "@/containers/delinquency-page";
import { HomePage } from "@/containers/home-page";
import { ImportPanel } from "@/containers/import-panel";
import { IndicatorsPage } from "@/containers/indicators-page";
import { PricingPage } from "@/containers/pricing-page";
import { RevenueExpensesPage } from "@/containers/revenue-expenses-page";
import { useActiveMonths, useDataQuality, useIsEmptyData, usePersistenceWarning } from "@/hooks";

import { APP_TABS, DEFAULT_APP_TAB, findAppTab, isAppTabKey, type AppTabKey } from "./tabs";

export interface AppShellProps {
  initialKey?: AppTabKey;
}

export function AppShell({ initialKey = DEFAULT_APP_TAB }: AppShellProps) {
  const [activeKey, setActiveKey] = useState<AppTabKey>(initialKey);
  const [toast, setToast] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const focusMainOnPopulateRef = useRef(false);
  const dataQuality = useDataQuality();
  const activeMonths = useActiveMonths();
  const isEmptyData = useIsEmptyData();
  const persistence = usePersistenceWarning();

  useEffect(() => {
    if (isEmptyData || !focusMainOnPopulateRef.current) return;

    focusMainOnPopulateRef.current = false;
    mainRef.current?.focus();
  }, [isEmptyData]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSelect = (key: string) => {
    if (isAppTabKey(key)) setActiveKey(key);
  };

  const handleImportSuccess = (message: string) => {
    setToast(message);
    if (isEmptyData) focusMainOnPopulateRef.current = true;
  };

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Pular para o conteúdo
      </a>
      <TopBar actions={<ImportPanel onImportSuccess={handleImportSuccess} />} />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[15rem_1fr]">
        <AppNav
          items={APP_TABS.map(({ key, label }) => ({ key, label }))}
          activeKey={activeKey}
          onSelect={handleSelect}
        />
        <main
          ref={mainRef}
          id="main-content"
          tabIndex={-1}
          className="flex min-w-0 flex-col gap-4 focus:outline-none"
        >
          <p aria-live="polite" aria-atomic="true" className="sr-only">
            {findAppTab(activeKey).title}
          </p>
          <PersistenceWarning visible={persistence.warning} onDismiss={persistence.dismiss} />
          {isEmptyData ? (
            <ErrorBoundary resetKey={activeKey}>
              <EmptyState
                action={<ImportPanel variant="primary" onImportSuccess={handleImportSuccess} />}
              />
            </ErrorBoundary>
          ) : (
            <>
              <BaseSummary dataQuality={dataQuality} activeMonths={activeMonths} />
              <ErrorBoundary resetKey={activeKey}>
                {activeKey === "home" ? (
                  <HomePage onNavigate={handleSelect} />
                ) : activeKey === "cheques" ? (
                  <DelinquencyPage />
                ) : activeKey === "despesas" ? (
                  <RevenueExpensesPage />
                ) : activeKey === "orcamento" ? (
                  <BudgetPage />
                ) : activeKey === "indicadores" ? (
                  <IndicatorsPage />
                ) : activeKey === "precificacao" ? (
                  <PricingPage />
                ) : (
                  <DebtPage />
                )}
              </ErrorBoundary>
            </>
          )}
        </main>
      </div>
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
