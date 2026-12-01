import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";

import {
  isPriceLaborCategory,
  isPriceOtherCategory,
  laborPricingItems,
  otherPricingItems,
  pricingForRange,
} from "./pricing";
import { selectMonthRange } from "./month-selection";

const months = (values: number[]) => Array.from({ length: 12 }, (_, i) => values[i] ?? 0);

const expenseGroups = [
  { dre: "Despesas com Pessoal", category: "Salários", actual: months([10, 20, 30]) },
  { dre: "Despesas com Pessoal", category: "Vale Refeição", actual: months([99, 99, 99]) },
  { dre: "Despesas Administrativas", category: "Aluguel", actual: months([5, 5, 5]) },
  { dre: "Despesas Administrativas", category: "Categoria Nova", actual: months([7, 7, 7]) },
];

describe("pricing calculations", () => {
  it("includes only allowlisted labor categories", () => {
    expect(isPriceLaborCategory(expenseGroups[0])).toBe(true);
    expect(isPriceLaborCategory(expenseGroups[1])).toBe(false);
    expect(laborPricingItems(expenseGroups).map((item) => item.category)).toEqual(["Salários"]);
  });

  it("includes only allowlisted other categories and excludes personal expenses", () => {
    expect(isPriceOtherCategory(expenseGroups[2])).toBe(true);
    expect(isPriceOtherCategory(expenseGroups[0])).toBe(false);
    expect(isPriceOtherCategory(expenseGroups[3])).toBe(false);
    expect(otherPricingItems(expenseGroups).map((item) => item.category)).toEqual(["Aluguel"]);
  });

  it("computes period totals and averages", () => {
    const pricing = pricingForRange(expenseGroups, selectMonthRange(MONTHS, 0, 2));

    expect(pricing.laborTotal).toBe(60);
    expect(pricing.laborAverage).toBe(20);
    expect(pricing.otherTotal).toBe(15);
    expect(pricing.otherAverage).toBe(5);
  });

  it("maps month names to calendar slots for non-prefix active lists", () => {
    const pricing = pricingForRange(expenseGroups, selectMonthRange(MONTHS.slice(1, 3), 0, 1));

    expect(pricing.laborTotal).toBe(50);
    expect(pricing.laborAverage).toBe(25);
  });
});
