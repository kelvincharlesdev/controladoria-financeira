import { describe, expect, it } from "vitest";

import { delinquencyConcentrationChart } from "./chart-models";

describe("delinquencyConcentrationChart", () => {
  it("builds horizontal risk-colored bars without a legend", () => {
    const chart = delinquencyConcentrationChart([
      { name: "Credor C", returned: 300, risk: "critical" },
      { name: "Credor B", returned: 150, risk: "warning" },
      { name: "Credor A", returned: 30, risk: "good" },
    ]);

    expect(chart.labels).toEqual(["Credor C", "Credor B", "Credor A"]);
    expect(chart.series[0]).toMatchObject({
      label: "Valor devolvido",
      kind: "bar",
      color: "#2878bd",
      colors: ["#ff1744", "#ffff8d", "#16856b"],
    });
    expect(chart.series[0]?.data).toEqual([300, 150, 30]);
    expect(chart.indexAxis).toBe("y");
    expect(chart.showLegend).toBe(false);
  });

  it("renders an empty chart without creditors", () => {
    const chart = delinquencyConcentrationChart([]);

    expect(chart.labels).toEqual([]);
    expect(chart.series[0]?.data).toEqual([]);
    expect(chart.summary).toBe("Sem credores no período.");
  });
});
