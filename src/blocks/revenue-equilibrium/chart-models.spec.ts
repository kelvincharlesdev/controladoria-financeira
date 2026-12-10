import { describe, expect, it } from "vitest";

import { revenueEquilibriumChart } from "./chart-models";

describe("revenueEquilibriumChart", () => {
  it("builds the four daily projection curves with dashed forecast lines", () => {
    const chart = revenueEquilibriumChart({
      labels: ["01", "02"],
      budget: [100, 200],
      actual: [50, null],
      forecast: [80, 160],
      required: [120, 240],
    });

    expect(chart.labels).toEqual(["01", "02"]);
    expect(chart.series).toHaveLength(4);
    expect(chart.series[0]).toMatchObject({
      label: "Meta orçamentária",
      kind: "line",
      color: "#2878bd",
    });
    expect(chart.series[1]).toMatchObject({
      label: "Faturamento informado (interpolação)",
      data: [50, null],
      color: "#0f8f9d",
    });
    expect(chart.series[2]).toMatchObject({
      label: "Projeção histórica + tendência",
      color: "#ff1744",
      dash: [7, 5],
    });
    expect(chart.series[3]).toMatchObject({
      label: "Faturamento necessário ao equilíbrio",
      color: "#3559a8",
      dash: [3, 5],
    });
    expect(chart.axes).toEqual([{ id: "value", format: "compact", position: "left" }]);
    expect(chart.ariaLabel).toContain("Projeção de faturamento");
  });
});
