import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RevenueExpensesFilters } from "./revenue-expenses-filters";

const monthOptions = [
  { index: 0, month: "Janeiro" },
  { index: 1, month: "Fevereiro" },
  { index: 2, month: "Março" },
];

const dreOptions = ["Despesas Administrativas", "Despesas com Pessoal", "Investimento"];

describe("RevenueExpensesFilters", () => {
  it("renders the legacy period and DRE controls", () => {
    const html = renderToStaticMarkup(
      <RevenueExpensesFilters
        start={0}
        end={2}
        monthOptions={monthOptions}
        dre="all"
        dreOptions={dreOptions}
        onStartChange={() => undefined}
        onEndChange={() => undefined}
        onDreChange={() => undefined}
      />,
    );

    expect(html).toContain("Período inicial");
    expect(html).toContain("Período final");
    expect(html).toContain("Grupo Omie");
    expect(html).toContain("Todos os grupos");
    expect(html).toContain("Janeiro");
    expect(html).toContain("Março");
    expect(html).toContain("Despesas Administrativas");
    expect(html).toContain('selected=""');
  });

  it("falls back an unknown DRE to all groups", () => {
    const html = renderToStaticMarkup(
      <RevenueExpensesFilters
        start={0}
        end={2}
        monthOptions={monthOptions}
        dre="Desconhecido"
        dreOptions={dreOptions}
        onStartChange={() => undefined}
        onEndChange={() => undefined}
        onDreChange={() => undefined}
      />,
    );

    expect(html).toContain('<option value="all" selected="">Todos os grupos</option>');
  });
});
