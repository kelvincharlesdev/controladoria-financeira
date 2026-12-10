import { describe, expect, it } from "vitest";

import { expenseTrendChart } from "./chart-models";

describe("expenseTrendChart", () => {
  it("builds the bar plus moving-average chart", () => {
    const chart = expenseTrendChart(["Janeiro", "Fevereiro"], [1000, 1200], [1000, 1100]);

    expect(chart.labels).toEqual(["Janeiro", "Fevereiro"]);
    expect(chart.series).toHaveLength(2);
    expect(chart.series[0]).toMatchObject({
      label: "Despesa realizada",
      kind: "bar",
      data: [1000, 1200],
      color: "#2878bd",
      maxBarThickness: 48,
    });
    expect(chart.series[1]).toMatchObject({
      label: "Média móvel 3 meses",
      kind: "line",
      data: [1000, 1100],
      color: "#25a6c4",
    });
    expect(chart.axes).toEqual([{ id: "value", format: "compact", position: "left" }]);
    expect(chart.ariaLabel).toContain("Evolução das despesas");
  });
});
