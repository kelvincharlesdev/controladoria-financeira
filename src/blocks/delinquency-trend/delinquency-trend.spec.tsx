import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { delinquencyMonthlyChart } from "./chart-models";
import { DelinquencyTrend, delinquencyTrendLabel } from "./delinquency-trend";

function chart() {
  return delinquencyMonthlyChart([
    { month: "Janeiro", returned: 10, rate: 0.01, hasData: true },
    { month: "Fevereiro", returned: 20, rate: 0.025, hasData: true },
  ]);
}

describe("delinquencyTrendLabel", () => {
  it("uses the legacy trend wording", () => {
    expect(delinquencyTrendLabel({ change: 1.5, level: "critical" })).toBe(
      "Deterioração de 150,0%",
    );
    expect(delinquencyTrendLabel({ change: 0.05, level: "warning" })).toBe("Alta de 5,0%");
    expect(delinquencyTrendLabel({ change: -0.2, level: "good" })).toBe("Melhora de 20,0%");
    expect(delinquencyTrendLabel({ change: null, level: "warning" })).toBe(
      "Sem comparação mensal válida",
    );
  });
});

describe("DelinquencyTrend", () => {
  it("renders the legacy panel, pill, and labeled chart", () => {
    const html = renderToStaticMarkup(
      <DelinquencyTrend trend={{ change: 1.5, level: "critical" }} chart={chart()} />,
    );

    expect(html).toContain("Evolução mensal das devoluções");
    expect(html).toContain("Percentual devolvido e valor financeiro por mês.");
    expect(html).toContain("Deterioração de 150,0%");
    expect(html).toContain(
      'aria-label="Cheques devolvidos — evolução mensal das devoluções"',
    );
  });
});
