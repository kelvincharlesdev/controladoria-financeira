import { formatDateTime } from "@/core/format";
import type { ImportDataQuality, MonthName } from "@/types";

export interface BaseSummaryModel {
  source: string;
  updatedAt: string;
  lastMonth: string;
  warningCount: number;
  warningLabel: string | null;
  warningText: string;
}

export function buildBaseSummary(
  dataQuality: ImportDataQuality,
  activeMonths: readonly MonthName[],
): BaseSummaryModel {
  const source = (dataQuality.source ?? []).filter(Boolean).join(", ") || "base incorporada";
  const updatedAt = formatDateTime(dataQuality.importedAt) ?? "data não informada";
  const lastMonth = activeMonths.at(-1) ?? "Janeiro";
  const warningCount = dataQuality.warnings?.length ?? 0;
  const warningLabel = warningCount ? `${warningCount} validação(ões) gerencial(is)` : null;
  const warningText = warningCount
    ? "registrada(s); o painel não transforma ausência de dado em zero."
    : "Validação estrutural sem alertas relevantes.";

  return { source, updatedAt, lastMonth, warningCount, warningLabel, warningText };
}
