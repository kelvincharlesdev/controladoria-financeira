import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";

import {
  PRICE_LABOR_CATEGORIES,
  PRICE_SCENARIOS,
  isPriceLaborCategory,
  isPriceOtherCategory,
  laborPricingItems,
  otherPricingItems,
  pricingComposition,
  pricingForRange,
  pricingScenarios,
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

describe("pricing scenarios", () => {
  it("keeps the advertised labor category count", () => {
    expect(PRICE_LABOR_CATEGORIES.size).toBe(19);
  });

  it("uses the fixed piece volumes and highlights 6.000", () => {
    const scenarios = pricingScenarios(60000);

    expect(scenarios.map((scenario) => scenario.pieces)).toEqual([...PRICE_SCENARIOS]);
    expect(scenarios[0].costPerPiece).toBe(12);
    expect(scenarios.filter((scenario) => scenario.highlighted)).toHaveLength(1);
    expect(scenarios[3]).toMatchObject({ pieces: 6000, highlighted: true });
  });

  it("returns zero costs for a zero average", () => {
    expect(pricingScenarios(0).every((scenario) => scenario.costPerPiece === 0)).toBe(true);
  });
});

describe("pricing composition", () => {
  const compositionGroups = [
    { dre: "Despesas com Pessoal", category: "Salários", actual: months([10]) },
    { dre: "Despesas com Pessoal", category: "Adiantamento", actual: months([5]) },
    { dre: "Despesas com Pessoal", category: "Vale Refeição", actual: months([99]) },
    { dre: "Despesas Administrativas", category: "Telefonia", actual: months([3]) },
    { dre: "Despesas Administrativas", category: "Aluguel", actual: months([7]) },
    { dre: "Despesas Administrativas", category: "Energia Elétrica", actual: months([0]) },
    { dre: "Despesas Administrativas", category: "Categoria Nova", actual: months([7]) },
    { dre: "Investimento", category: "Veículos", actual: months([2]) },
  ];

  it("orders groups, filters zero values, and sorts categories", () => {
    const composition = pricingComposition(
      compositionGroups,
      selectMonthRange(MONTHS, 0, 0),
    );

    expect(composition.map((group) => group.name)).toEqual([
      "Despesas com Pessoal",
      "Despesas Administrativas",
      "Investimento",
    ]);

    expect(composition[0]).toMatchObject({ total: 15 });
    expect(composition[0].categories.map((category) => category.name)).toEqual([
      "Adiantamento",
      "Salários",
    ]);
    expect(composition[1].categories.map((category) => category.name)).toEqual([
      "Aluguel",
      "Telefonia",
    ]);
  });

  it("excludes non-allowlisted categories and zero groups", () => {
    const composition = pricingComposition(
      compositionGroups,
      selectMonthRange(MONTHS, 0, 0),
    );
    const names = composition.flatMap((group) =>
      group.categories.map((category) => category.name),
    );

    expect(names).not.toContain("Vale Refeição");
    expect(names).not.toContain("Categoria Nova");
    expect(names).not.toContain("Energia Elétrica");
  });

  it("returns an empty composition when no group has movement", () => {
    expect(pricingComposition(compositionGroups, selectMonthRange(MONTHS, 6, 11))).toEqual([]);
  });
});
