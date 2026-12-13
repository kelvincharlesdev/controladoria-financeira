import { describe, expect, it } from "vitest";

import { managerialPressureChart } from "./chart-models";

describe("managerialPressureChart", () => {
  it("renders the investment and loan pressure series as percentages", () => {
    const chart = managerialPressureChart({
      labels: ["Jan", "Fev"],
      investment: [2.1, 1.9],
      debt: [3.2, null],
    });

    expect(chart.labels).toEqual(["Jan", "Fev"]);
    expect(chart.series[0]).toMatchObject({
      label: "Pressão dos investimentos",
      kind: "line",
      data: [2.1, 1.9],
      color: "#3559a8",
      axis: "rate",
    });
    expect(chart.series[1]).toMatchObject({
      label: "Pressão sobre empréstimos",
      kind: "line",
      data: [3.2, null],
      color: "#ff1744",
      axis: "rate",
    });
    expect(chart.axes?.[0]).toMatchObject({ id: "rate", format: "percent" });
    expect(chart.ariaLabel).toContain("Pressões sobre o faturamento");
  });
});
