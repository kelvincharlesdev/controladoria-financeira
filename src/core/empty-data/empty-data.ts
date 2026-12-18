import type { AppData } from "@/types";

export const EMPTY_APP_DATA: AppData = {
  revenue: {
    months: [],
    channels: [],
    totals: [],
    hasTargets: false,
  },
  delinquency: [],
  expenseGroups: [],
  budgetGroups: [],
  indicators: [],
  dataQuality: {
    source: [],
    importedAt: null,
    baseCutoffDate: null,
    warnings: [],
    audit: null,
  },
};

export function isEmptyAppData(data: AppData): boolean {
  return (
    data.dataQuality.source.length === 0 &&
    data.dataQuality.importedAt === null &&
    data.dataQuality.baseCutoffDate === null &&
    data.dataQuality.warnings.length === 0 &&
    data.dataQuality.audit === null &&
    data.revenue.months.length === 0 &&
    data.revenue.channels.length === 0 &&
    data.revenue.totals.length === 0 &&
    !data.revenue.hasTargets &&
    data.delinquency.length === 0 &&
    data.expenseGroups.length === 0 &&
    data.budgetGroups.length === 0 &&
    data.indicators.length === 0 &&
    !data.debtProjection
  );
}
