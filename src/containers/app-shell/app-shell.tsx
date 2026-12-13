"use client";

import { useState } from "react";

import { AppNav } from "@/components/app-nav";
import { BaseSummary } from "@/components/base-summary";
import { PlaceholderPage } from "@/components/placeholder-page";
import { TopBar } from "@/components/top-bar";
import { BudgetPage } from "@/containers/budget-page";
import { DelinquencyPage } from "@/containers/delinquency-page";
import { HomePage } from "@/containers/home-page";
import { ImportPanel } from "@/containers/import-panel";
import { IndicatorsPage } from "@/containers/indicators-page";
import { PricingPage } from "@/containers/pricing-page";
import { RevenueExpensesPage } from "@/containers/revenue-expenses-page";
import { useActiveMonths, useDataQuality } from "@/hooks";

import { APP_TABS, DEFAULT_APP_TAB, findAppTab, isAppTabKey, type AppTabKey } from "./tabs";

export interface AppShellProps {
  initialKey?: AppTabKey;
}

export function AppShell({ initialKey = DEFAULT_APP_TAB }: AppShellProps) {
  const [activeKey, setActiveKey] = useState<AppTabKey>(initialKey);
  const dataQuality = useDataQuality();
  const activeMonths = useActiveMonths();
  const activeTab = findAppTab(activeKey);

  const handleSelect = (key: string) => {
    if (isAppTabKey(key)) setActiveKey(key);
  };

  return (
    <div className="min-h-screen">
      <TopBar actions={<ImportPanel />} />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[15rem_1fr]">
        <AppNav
          items={APP_TABS.map(({ key, label }) => ({ key, label }))}
          activeKey={activeKey}
          onSelect={handleSelect}
        />
        <main className="flex min-w-0 flex-col gap-4">
          <BaseSummary dataQuality={dataQuality} activeMonths={activeMonths} />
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
            <PlaceholderPage title={activeTab.title} description={activeTab.description} />
          )}
        </main>
      </div>
    </div>
  );
}
