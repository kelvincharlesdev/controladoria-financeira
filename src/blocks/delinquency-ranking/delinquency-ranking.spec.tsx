import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrencyDetailed, formatPercent } from "@/core/format";

import { DelinquencyRanking } from "./delinquency-ranking";

const rows = [
  {
    name: "Credor Sintético B",
    deposited: 800,
    returned: 20,
    rate: 0.025,
    risk: { key: "good" as const, label: "Controlado" },
  },
  {
    name: "Credor Sintético A",
    deposited: 1000,
    returned: 10,
    rate: 0.01,
    risk: { key: "good" as const, label: "Controlado" },
  },
];

describe("DelinquencyRanking", () => {
  it("renders the legacy ranking columns and formatted values", () => {
    const html = renderToStaticMarkup(<DelinquencyRanking ranking={rows} />);

    expect(html).toContain("Ranking de risco");
    expect(html).toContain("Taxa ponderada considerando o total depositado.");
    for (const label of ["Credor", "Depositado", "Devolvido", "Taxa", "Risco"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain("Credor Sintético B");
    expect(html).toContain(formatCurrencyDetailed(800));
    expect(html).toContain(formatCurrencyDetailed(20));
    expect(html).toContain(formatPercent(0.025));
    expect(html).toContain("Controlado");
  });

  it("renders the legacy empty row", () => {
    const html = renderToStaticMarkup(<DelinquencyRanking ranking={[]} />);

    expect(html).toContain("Nenhum credor encontrado para os filtros aplicados.");
    expect(html).toContain('colSpan="5"');
  });
});
