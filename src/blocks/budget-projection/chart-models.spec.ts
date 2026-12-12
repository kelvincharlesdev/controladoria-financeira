import { describe, expect, it } from "vitest";

import { budgetCurveChart } from "./chart-models";

describe("budgetCurveChart", () => {
  it("builds the three daily curves with the dashed projection", () => {
    const chart = budgetCurveChart({
      labels: ["01", "02", "03"],
      expected: [10, 20, 30],
      actual: [12, 24, null],
      projected: [null, 12, 36],
    });

    expect(chart.labels).toEqual(["01", "02", "03"]);
    expect(chart.series).toHaveLength(3);
    expect(chart.series[0]).toMatchObject({
      label: "Curva esperada do orçamento",
      kind: "line",
      data: [10, 20, 30],
      color: "#2878bd",
    });
    expect(chart.series[1]).toMatchObject({
      label: "Realizado acumulado até o corte",
      kind: "line",
      data: [12, 24, null],
      color: "#0f8f9d",
    });
    expect(chart.series[2]).toMatchObject({
      label: "Tendência projetada",
      kind: "line",
      data: [null, 12, 36],
      color: "#ff1744",
      dash: [7, 5],
    });
    expect(chart.axes).toEqual([{ id: "value", format: "compact", position: "left" }]);
    expect(chart.ariaLabel).toContain("Projeção linear do mês");
  });
});
