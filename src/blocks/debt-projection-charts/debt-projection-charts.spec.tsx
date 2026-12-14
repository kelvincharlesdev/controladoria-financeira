import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { debtCommitmentChart, debtInstitutionChart } from "./chart-models";
import { DebtProjectionCharts } from "./debt-projection-charts";

describe("DebtProjectionCharts", () => {
  it("renders both projection chart panels", () => {
    const html = renderToStaticMarkup(
      <DebtProjectionCharts
        line={debtCommitmentChart({ labels: ["nov. de 26"], totals: [1500] })}
        institution={debtInstitutionChart({ labels: ["Caixa"], totals: [1350] })}
      />,
    );

    expect(html).toContain("Evolução do comprometimento mensal");
    expect(html).toContain("Total de parcelas projetadas por instituição");
    expect(html).toContain('aria-label="Evolução do comprometimento mensal"');
    expect(html).toContain('aria-label="Total de parcelas projetadas por instituição"');
  });
});
