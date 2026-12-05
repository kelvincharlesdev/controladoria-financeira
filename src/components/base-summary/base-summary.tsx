import type { ImportDataQuality, MonthName } from "@/types";

import { buildBaseSummary } from "./summary";

export interface BaseSummaryProps {
  dataQuality: ImportDataQuality;
  activeMonths: readonly MonthName[];
}

export function BaseSummary({ dataQuality, activeMonths }: BaseSummaryProps) {
  const summary = buildBaseSummary(dataQuality, activeMonths);

  return (
    <section
      aria-label="Base ativa"
      className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950"
    >
      <p>
        <strong>Base ativa:</strong> {summary.source} · atualização {summary.updatedAt}. Último
        mês com alguma informação de fechamento: <strong>{summary.lastMonth}</strong>.{" "}
        {summary.warningLabel ? (
          <>
            <strong>{summary.warningLabel}</strong> {summary.warningText}
          </>
        ) : (
          summary.warningText
        )}
      </p>
    </section>
  );
}
