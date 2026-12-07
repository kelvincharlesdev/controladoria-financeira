"use client";

import { useState } from "react";

import { AppNav } from "@/components/app-nav";
import { BaseSummary } from "@/components/base-summary";
import { PlaceholderPage } from "@/components/placeholder-page";
import { TopBar } from "@/components/top-bar";
import { ImportPanel } from "@/containers/import-panel";
import { PricingPage } from "@/containers/pricing-page";
import { useActiveMonths, useDataQuality } from "@/hooks";

import { APP_TABS, DEFAULT_APP_TAB, findAppTab, isAppTabKey, type AppTabKey } from "./tabs";

export function AppShell() {
  const [activeKey, setActiveKey] = useState<AppTabKey>(DEFAULT_APP_TAB);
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
          {activeKey === "precificacao" ? (
            <PricingPage />
          ) : (
            <PlaceholderPage title={activeTab.title} description={activeTab.description} />
          )}
        </main>
      </div>
    </div>
  );
}
