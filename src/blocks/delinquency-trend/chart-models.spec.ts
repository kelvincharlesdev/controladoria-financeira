import { describe, expect, it } from "vitest";

import { delinquencyMonthlyChart } from "./chart-models";

describe("delinquencyMonthlyChart", () => {
  it("builds returned bars and the rate line with full month labels", () => {
    const chart = delinquencyMonthlyChart([
      { month: "Janeiro", returned: 10, rate: 0.01, hasData: true },
      { month: "Fevereiro", returned: 20, rate: 0.025, hasData: true },
      { month: "Março", returned: null, rate: null, hasData: false },
    ]);

    expect(chart.labels).toEqual(["Janeiro", "Fevereiro", "Março"]);
    expect(chart.series[0]).toMatchObject({
      label: "Taxa de devolução",
      kind: "line",
      color: "#3559a8",
      axis: "rate",
    });
    expect(chart.series[0]?.data).toEqual([1, 2.5, 0]);
    expect(chart.series[1]).toMatchObject({
      label: "Valor devolvido",
      kind: "bar",
      color: "#2878bd",
      axis: "value",
      maxBarThickness: 44,
    });
    expect(chart.series[1]?.data).toEqual([10, 20, null]);
    expect(chart.axes).toEqual([
      { id: "value", format: "compact", position: "left" },
      { id: "rate", format: "percent", position: "right" },
    ]);
  });
});
