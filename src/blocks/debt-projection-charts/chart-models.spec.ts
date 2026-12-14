import { describe, expect, it } from "vitest";

import { debtCommitmentChart, debtInstitutionChart } from "./chart-models";

describe("debt projection chart models", () => {
  it("builds the monthly commitment line with fill and a currency axis", () => {
    const chart = debtCommitmentChart({
      labels: ["nov. de 26", "dez. de 26"],
      totals: [1500, 1350],
    });

    expect(chart.ariaLabel).toBe("Evolução do comprometimento mensal");
    expect(chart.labels).toEqual(["nov. de 26", "dez. de 26"]);
    expect(chart.series[0]).toMatchObject({
      label: "Comprometimento mensal",
      kind: "line",
      data: [1500, 1350],
      color: "#ff1744",
      background: "rgba(255,23,68,.10)",
      fill: true,
      axis: "value",
    });
    expect(chart.axes).toEqual([{ id: "value", format: "currency", position: "left" }]);
  });

  it("builds the horizontal institution bar chart", () => {
    const chart = debtInstitutionChart({
      labels: ["Caixa", "BB"],
      totals: [1350, 1080],
    });

    expect(chart.ariaLabel).toBe("Total de parcelas projetadas por instituição");
    expect(chart.indexAxis).toBe("y");
    expect(chart.series[0]).toMatchObject({
      kind: "bar",
      data: [1350, 1080],
      color: "#d6c900",
      background: "#ffff8d",
      axis: "value",
    });
    expect(chart.axes).toEqual([{ id: "value", format: "currency", position: "left" }]);
  });
});
