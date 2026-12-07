import { selectMonthRange } from "@/core/domain/month-selection";
import { pricingComposition, pricingForRange, pricingScenarios } from "@/core/domain/pricing";
import {
  MONTHS,
  type ExpenseGroup,
  type PricingCompositionGroup,
  type PricingScenario,
} from "@/types";

export interface PricingView {
  start: number;
  end: number;
  count: number;
  laborTotal: number;
  laborAverage: number;
  otherTotal: number;
  otherAverage: number;
  laborScenarios: PricingScenario[];
  otherScenarios: PricingScenario[];
  composition: PricingCompositionGroup[];
}

export function buildPricingView(
  groups: readonly ExpenseGroup[],
  start: number,
  end: number,
): PricingView {
  const range = selectMonthRange(MONTHS, start, end);
  const pricing = pricingForRange(groups, range);

  return {
    start: range.start,
    end: range.end,
    count: range.months.length,
    laborTotal: pricing.laborTotal,
    laborAverage: pricing.laborAverage,
    otherTotal: pricing.otherTotal,
    otherAverage: pricing.otherAverage,
    laborScenarios: pricingScenarios(pricing.laborAverage),
    otherScenarios: pricingScenarios(pricing.otherAverage),
    composition: pricingComposition(groups, range),
  };
}
