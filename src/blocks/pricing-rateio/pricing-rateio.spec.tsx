import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrencyDetailed } from "@/core/format";
import { pricingScenarios } from "@/core/domain/pricing";

import { PricingRateio } from "./pricing-rateio";

function render(overrides: Partial<Parameters<typeof PricingRateio>[0]> = {}): string {
  return renderToStaticMarkup(
    <PricingRateio
      title="Rateio 1 — Mão de Obra"
      subtitle="Considera exclusivamente as categorias informadas."
      total={300000}
      average={60000}
      scenarios={pricingScenarios(60000)}
      note="Cálculo: média mensal ÷ peças."
      {...overrides}
    />,
  );
}

describe("PricingRateio", () => {
  it("renders totals, averages, and the calculation note", () => {
    const html = render();

    expect(html).toContain("Rateio 1 — Mão de Obra");
    expect(html).toContain("Total no período");
    expect(html).toContain(formatCurrencyDetailed(300000));
    expect(html).toContain("Média mensal");
    expect(html).toContain(formatCurrencyDetailed(60000));
    expect(html).toContain("Cálculo: média mensal ÷ peças.");
  });

  it("renders zero totals for an empty range", () => {
    const html = render({ total: 0, average: 0, scenarios: pricingScenarios(0) });
    const zero = formatCurrencyDetailed(0);

    expect(html.split(zero)).toHaveLength(9);
  });

  it("renders the six fixed scenarios with formatted per-piece costs", () => {
    const html = render();

    expect(html.match(/<tr/g)).toHaveLength(7);
    expect(html).toContain("5.000 peças/mês");
    expect(html).toContain("7.500 peças/mês");
    expect(html).toContain(formatCurrencyDetailed(12));
  });

  it("highlights only the 6.000 row", () => {
    const html = render();
    const rows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? [];

    const highlighted = rows.filter((row) => row.includes("6.000 peças/mês"));
    expect(highlighted).toHaveLength(1);
    expect(highlighted[0]).toContain("border-t-2");

    const other = rows.find((row) => row.includes("5.000 peças/mês"));
    expect(other).toBeDefined();
    expect(other).not.toContain("border-t-2");
  });
});
