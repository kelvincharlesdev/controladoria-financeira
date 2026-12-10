import { describe, expect, it } from "vitest";

import { revenueExpenseComparisonChart } from "./chart-models";

describe("revenueExpenseComparisonChart", () => {
  it("builds the legacy dual-axis comparison chart", () => {
    const chart = revenueExpenseComparisonChart({
      labels: ["Janeiro", "Fevereiro"],
      revenue: [100, null],
      expense: [60, 50],
      efficiency: [0.4, null],
    });

    expect(chart.labels).toEqual(["Janeiro", "Fevereiro"]);
    expect(chart.series).toHaveLength(3);
    expect(chart.series[0]).toMatchObject({
      label: "Faturamento",
      kind: "bar",
      data: [100, null],
      color: "#2878bd",
      axis: "value",
    });
    expect(chart.series[1]).toMatchObject({
      label: "Despesas",
      kind: "bar",
      data: [60, 50],
      color: "#0f8f9d",
    });
    expect(chart.series[2]).toMatchObject({
      label: "Eficiência operacional",
      kind: "line",
      data: [40, null],
      color: "#3559a8",
      axis: "rate",
    });
    expect(chart.axes).toEqual([
      { id: "value", format: "compact", position: "left" },
      { id: "rate", format: "percent", position: "right" },
    ]);
    expect(chart.ariaLabel).toContain("Faturamento x Despesas");
  });
});
