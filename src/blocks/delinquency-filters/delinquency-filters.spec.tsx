import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DelinquencyFilters } from "./delinquency-filters";

function renderFilters(): string {
  return renderToStaticMarkup(
    <DelinquencyFilters
      start={0}
      end={1}
      monthOptions={[
        { index: 0, month: "Janeiro" },
        { index: 1, month: "Fevereiro" },
      ]}
      creditor="all"
      creditorOptions={["Credor A", "Credor B"]}
      risk="all"
      onStartChange={() => {}}
      onEndChange={() => {}}
      onCreditorChange={() => {}}
      onRiskChange={() => {}}
    />,
  );
}

describe("DelinquencyFilters", () => {
  it("renders the four legacy filters", () => {
    const html = renderFilters();

    expect(html).toContain("Período inicial");
    expect(html).toContain("Período final");
    expect(html).toContain("Credor");
    expect(html).toContain("Faixa de risco");
    expect((html.match(/<select/g) ?? []).length).toBe(4);
  });

  it("lists available months and creditor options", () => {
    const html = renderFilters();

    expect(html).toContain("Janeiro");
    expect(html).toContain("Fevereiro");
    expect(html).not.toContain("Março");
    expect(html).toContain("Todos os credores");
    expect(html).toContain("Credor A");
    expect(html).toContain("Credor B");
  });

  it("renders the legacy risk buckets", () => {
    const html = renderFilters();

    expect(html).toContain("Todas");
    expect(html).toContain("Até 3%");
    expect(html).toContain("Acima de 3% até 5%");
    expect(html).toContain("Acima de 5%");
  });

  it("selects the supplied range", () => {
    const html = renderFilters();

    expect(html).toContain('value="0"');
    expect(html).toContain('value="1"');
    expect((html.match(/selected=""/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
