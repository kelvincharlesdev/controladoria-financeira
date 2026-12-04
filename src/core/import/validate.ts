import { formatCurrencyDetailed, formatNumber } from "@/core/format";
import {
  MONTHS,
  type ImportDiagnostic,
  type MonthName,
  type ParsedImportData,
} from "@/types";

import { budgetCategoryKey, isValidCategoryLabel } from "./expenses";

export type ValidationInput = Partial<ParsedImportData> | null;

function duplicateKeys(groups: readonly { category: string }[] | undefined): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  (groups ?? []).forEach((group) => {
    const key = budgetCategoryKey(group.category);
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  });

  return [...duplicates];
}

export function validateParsedData(data: ValidationInput): ImportDiagnostic[] {
  if (!data) {
    return [
      {
        code: "validation-no-data",
        message: "Nenhuma aba compatível foi encontrada.",
      },
    ];
  }

  const errors: ImportDiagnostic[] = [];

  if (!data.expenseGroups?.length) {
    errors.push({
      code: "validation-expenses",
      message:
        "Não foi possível identificar as despesas realizadas na aba Soma por categoria.",
    });
  }
  if (!data.budgetGroups?.length) {
    errors.push({
      code: "validation-budget",
      message: "Não foi possível identificar o orçamento.",
    });
  }
  if (!data.budgetActualGroups?.length) {
    errors.push({
      code: "validation-budget-actual",
      message:
        "Não foi possível identificar o realizado da aba Soma por categoria.",
    });
  }
  if (!data.indicators?.length) {
    errors.push({
      code: "validation-indicators",
      message: "Não foi possível identificar os indicadores financeiros.",
    });
  }
  if (!data.delinquency?.length) {
    errors.push({
      code: "validation-delinquency",
      message: "Não foi possível identificar a inadimplência.",
    });
  }
  if (!data.revenue?.totals?.length) {
    errors.push({
      code: "validation-revenue",
      message: "Não foi possível identificar o faturamento por canal de venda.",
    });
  }

  const malformed = (data.budgetActualGroups ?? []).filter(
    (group) => !isValidCategoryLabel(group.category),
  );
  if (malformed.length) {
    errors.push({
      code: "validation-malformed-labels",
      message: "A aba Soma por categoria contém rótulos inválidos de categoria.",
    });
  }

  if (duplicateKeys(data.budgetGroups).length) {
    errors.push({
      code: "validation-duplicate-budget",
      message: "Há Grupos Omie duplicados na aba Orçamentos após normalização.",
    });
  }
  if (duplicateKeys(data.budgetActualGroups).length) {
    errors.push({
      code: "validation-duplicate-budget-actual",
      message:
        "Há categorias duplicadas na aba Soma por categoria após normalização.",
    });
  }

  return errors;
}

function monthsWithValuesFromGroups(
  groups: readonly { actual: readonly number[] }[] | undefined,
): MonthName[] {
  return MONTHS.filter((_, index) =>
    (groups ?? []).some((group) => Math.abs(Number(group.actual?.[index]) || 0) > 0),
  );
}

export function buildImportConsistencyWarnings(
  data: Partial<ParsedImportData>,
): string[] {
  const warnings: string[] = [];

  (data.revenue?.reconciliation ?? []).forEach((item) => {
    const tolerance = Math.max(1, Math.abs(item.total) * 0.001);
    if (Math.abs(item.difference) > tolerance) {
      warnings.push(
        `Faturamento ${item.month}: o Total (${formatCurrencyDetailed(
          item.total,
        )}) difere da soma dos canais (${formatCurrencyDetailed(
          item.channelsTotal,
        )}) em ${formatCurrencyDetailed(
          Math.abs(item.difference),
        )}. O dashboard manteve a coluna Total como referência.`,
      );
    }
  });

  (data.revenue?.targetReconciliation ?? []).forEach((item) => {
    const tolerance = Math.max(1, Math.abs(item.totalTarget) * 0.001);
    if (Math.abs(item.difference) > tolerance) {
      warnings.push(
        `Meta de faturamento ${item.month}: o total oficial (${formatCurrencyDetailed(
          item.totalTarget,
        )}) difere da soma das metas mapeadas para os canais atuais (${formatCurrencyDetailed(
          item.mappedTarget,
        )}) em ${formatCurrencyDetailed(
          Math.abs(item.difference),
        )}. Revisar a estrutura da aba de metas.`,
      );
    }
  });

  const expenseMonths = monthsWithValuesFromGroups(data.expenseGroups);
  const chequeMonths = (data.delinquency ?? [])
    .filter((month) => (month.creditors ?? []).length)
    .map((month) => month.month);
  const revenueMonths = (data.revenue?.totals ?? [])
    .filter((month) => Math.abs(month.revenue || 0) > 0)
    .map((month) => month.month);
  const indicatorMonths = MONTHS.filter((_, index) =>
    (data.indicators ?? []).some(
      (indicator) =>
        indicator.values?.[index] !== null &&
        indicator.values?.[index] !== undefined,
    ),
  );

  expenseMonths.forEach((month) => {
    if (!revenueMonths.includes(month)) {
      warnings.push(
        `${month}: há despesas/realizado, mas o faturamento ainda não foi informado.`,
      );
    }
    if (!chequeMonths.includes(month)) {
      warnings.push(
        `${month}: não há dados de inadimplência com movimento identificado.`,
      );
    }
    if (!indicatorMonths.includes(month)) {
      warnings.push(
        `${month}: não há indicador financeiro válido identificado.`,
      );
    }
  });

  (data.indicators ?? []).forEach((indicator) => {
    const history = indicator.history ?? [];

    for (let index = 1; index < history.length; index++) {
      const previous = Number(history[index - 1]?.value);
      const current = Number(history[index]?.value);
      if (!Number.isFinite(previous) || !Number.isFinite(current)) continue;

      const change =
        previous === 0 ? null : Math.abs((current - previous) / previous);
      if (current === 0 || (change !== null && change >= 0.8)) {
        warnings.push(
          `${indicator.name}: variação semanal atípica identificada em ${String(
            history[index]?.date,
          ).slice(0, 10)} (${formatNumber(previous)} → ${formatNumber(
            current,
          )}). Validar a origem antes de interpretar como tendência operacional.`,
        );
        break;
      }
    }
  });

  return [...new Set(warnings)];
}
