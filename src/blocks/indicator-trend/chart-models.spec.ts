import { describe, expect, it } from "vitest";

import { indicatorTrendChart } from "./chart-models";

describe("indicatorTrendChart", () => {
  it("renders the measurement and both target bands", () => {
    const chart = indicatorTrendChart({
      name: "Liquidez Corrente",
      dates: ["2026-01-10T12:00:00Z", "2026-02-10T12:00:00Z"],
      values: [2.5, 2.8],
      min: 2.5,
      max: 3.2,
    });

    expect(chart.labels).toEqual(["10/01/26", "10/02/26"]);
    expect(chart.series).toHaveLength(3);
    expect(chart.series[0]).toMatchObject({
      label: "Liquidez Corrente",
      kind: "line",
      data: [2.5, 2.8],
      color: "#2878bd",
    });
    expect(chart.series[1]).toMatchObject({
      label: "Meta mínima",
      data: [2.5, 2.5],
      color: "#ffff8d",
      dash: [6, 5],
    });
    expect(chart.series[2]).toMatchObject({
      label: "Meta máxima",
      data: [3.2, 3.2],
      color: "#16856b",
      dash: [6, 5],
    });
    expect(chart.axes?.[0]).toMatchObject({ format: "number", beginAtZero: false });
    expect(chart.ariaLabel).toContain("Evolução semanal");
  });

  it("omits the maximum target when it is not defined", () => {
    const chart = indicatorTrendChart({
      name: "Grau de Solvência",
      dates: ["2026-01-10T12:00:00Z"],
      values: [150],
      min: 100,
      max: null,
    });

    expect(chart.series.map((series) => series.label)).toEqual([
      "Grau de Solvência",
      "Meta mínima",
    ]);
  });

  it("omits both targets when none is defined", () => {
    const chart = indicatorTrendChart({
      name: "Liquidez Imediata",
      dates: ["2026-01-10T12:00:00Z"],
      values: [0.5],
      min: null,
      max: null,
    });

    expect(chart.series).toHaveLength(1);
  });
});
