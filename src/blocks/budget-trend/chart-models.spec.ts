import { describe, expect, it } from "vitest";

import { budgetTrendChart } from "./chart-models";

describe("budgetTrendChart", () => {
  it("builds the monthly budget and actual bars with legacy colors", () => {
    const chart = budgetTrendChart(["Janeiro", "Fevereiro"], [950, 1200], [1000, 1100]);

    expect(chart.labels).toEqual(["Janeiro", "Fevereiro"]);
    expect(chart.series).toHaveLength(2);
    expect(chart.series[0]).toMatchObject({
      label: "Orçamento",
      kind: "bar",
      data: [1000, 1100],
      color: "#2878bd",
      maxBarThickness: 48,
    });
    expect(chart.series[0].colors).toEqual([
      "rgba(40, 120, 189, 0.12)",
      "rgba(40, 120, 189, 0.12)",
    ]);
    expect(chart.series[1]).toMatchObject({
      label: "Realizado",
      kind: "bar",
      data: [950, 1200],
      color: "#0f8f9d",
    });
    expect(chart.axes).toEqual([{ id: "value", format: "compact", position: "left" }]);
    expect(chart.ariaLabel).toContain("Orçamento x realizado");
    expect(chart.summary).toContain("Valor orçado");
  });
});
