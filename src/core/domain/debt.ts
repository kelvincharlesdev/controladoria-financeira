import { normalizeText, safeDivide, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { BudgetGroup, ExpenseGroup, MonthName, Revenue } from "@/types";
import { isManagerialExpenseCategory } from "./expenses";

export interface ManagerialMonthRow {
  month: MonthName;
  index: number;
  revenue: number;
  totalExpenses: number;
  investments: number;
  investmentBudget: number;
  revolvingDebt: number;
  loanPrincipal: number;
  loanInterest: number;
  debtService: number;
  generationBeforeInvestments: number | null;
  investmentPressure: number | null;
  investmentCoverage: number | null;
  generationBeforeDebt: number | null;
  debtPressure: number | null;
  debtCoverage: number | null;
}

function categoryIncludes(category: string, terms: readonly string[]): boolean {
  const text = normalizeText(category || "");

  return terms.some((term) => text.includes(normalizeText(term)));
}

function groupValue(
  groups: readonly ExpenseGroup[],
  monthIndex: number,
  predicate: (item: ExpenseGroup) => boolean,
): number {
  return sum(
    groups
      .filter(predicate)
      .map((item) => Number(item.actual?.[monthIndex] || 0)),
  );
}

export function buildManagerialMonthlySeries(params: {
  revenue: Revenue | null | undefined;
  expenseGroups: readonly ExpenseGroup[];
  budgetGroups: readonly BudgetGroup[];
}): ManagerialMonthRow[] {
  const { revenue, expenseGroups, budgetGroups } = params;
  const revenueByMonth = new Map(
    (revenue?.totals ?? []).map((item) => [item.month, Number(item.revenue || 0)]),
  );

  return MONTHS.map((month, index) => {
    const revenueValue = Number(revenueByMonth.get(month) || 0);
    const totalExpenses = groupValue(expenseGroups, index, isManagerialExpenseCategory);
    const investments = groupValue(
      expenseGroups,
      index,
      (item) => normalizeText(item.dre || "") === normalizeText("Investimento"),
    );
    const revolvingDebt = groupValue(expenseGroups, index, (item) =>
      categoryIncludes(item.category, ["Empréstimos Bancários Rotativo"]),
    );
    const loanPrincipal = groupValue(expenseGroups, index, (item) =>
      categoryIncludes(item.category, ["Pagamento de Empréstimos"]),
    );
    const loanInterest = groupValue(expenseGroups, index, (item) =>
      categoryIncludes(item.category, ["Juros sobre Empréstimos"]),
    );
    const debtService = revolvingDebt + loanPrincipal + loanInterest;
    const investmentBudget = sum(
      budgetGroups
        .filter(
          (item) =>
            normalizeText(item.category || item.dre || "") === normalizeText("Investimento"),
        )
        .map((item) => Number(item.budget?.[index] || 0)),
    );
    const generationBeforeInvestments =
      revenueValue > 0 ? revenueValue - totalExpenses + investments : null;
    const investmentPressure = revenueValue > 0 ? safeDivide(investments, revenueValue) : null;
    const investmentCoverage =
      investments > 0 && generationBeforeInvestments !== null
        ? safeDivide(generationBeforeInvestments, investments)
        : null;
    const debtPressure = revenueValue > 0 ? safeDivide(debtService, revenueValue) : null;
    const generationBeforeDebt =
      revenueValue > 0 ? revenueValue - totalExpenses + investments + loanInterest : null;
    const debtCoverage =
      debtService > 0 && generationBeforeDebt !== null
        ? safeDivide(generationBeforeDebt, debtService)
        : null;

    return {
      month,
      index,
      revenue: revenueValue,
      totalExpenses,
      investments,
      investmentBudget,
      revolvingDebt,
      loanPrincipal,
      loanInterest,
      debtService,
      generationBeforeInvestments,
      investmentPressure,
      investmentCoverage,
      generationBeforeDebt,
      debtPressure,
      debtCoverage,
    };
  });
}
