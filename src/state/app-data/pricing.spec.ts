import { describe, expect, it } from "vitest";

import { buildPricingView } from "./pricing";

const months = (values: number[]) => Array.from({ length: 12 }, (_, i) => values[i] ?? 0);

const groups = [
  { dre: "Despesas com Pessoal", category: "Salários", actual: months([10, 20, 30]) },
  { dre: "Despesas Administrativas", category: "Aluguel", actual: months([5, 5, 5]) },
];

describe("buildPricingView", () => {
  it("normalizes reversed ranges and counts the inclusive months", () => {
    const view = buildPricingView(groups, 2, 0);

    expect(view.start).toBe(0);
    expect(view.end).toBe(2);
    expect(view.count).toBe(3);
    expect(view.laborTotal).toBe(60);
    expect(view.laborAverage).toBe(20);
    expect(view.otherTotal).toBe(15);
    expect(view.otherAverage).toBe(5);
  });

  it("wires scenarios and composition from the domain helpers", () => {
    const view = buildPricingView(groups, 0, 0);

    expect(view.laborScenarios).toHaveLength(6);
    expect(view.laborScenarios[0].costPerPiece).toBe(10 / 5000);
    expect(view.composition.map((group) => group.name)).toEqual([
      "Despesas com Pessoal",
      "Despesas Administrativas",
    ]);
  });
});
