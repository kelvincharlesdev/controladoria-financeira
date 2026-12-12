import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BudgetFilters } from "./budget-filters";

const monthOptions = [
  { index: 0, month: "Janeiro" },
  { index: 1, month: "Fevereiro" },
];

describe("BudgetFilters", () => {
  it("renders the legacy period and Grupo Omie selects", () => {
    const html = renderToStaticMarkup(
      <BudgetFilters
        start={0}
        end={1}
        monthOptions={monthOptions}
        dre="Despesas com Pessoal"
        dreOptions={["Despesas com Pessoal", "Investimento"]}
        onStartChange={() => undefined}
        onEndChange={() => undefined}
        onDreChange={() => undefined}
      />,
    );

    expect(html).toContain("Período inicial");
    expect(html).toContain("Período final");
    expect(html).toContain("Grupo Omie");
    expect(html).toContain("Todos os grupos");
    expect(html).toContain("Despesas com Pessoal");
    expect(html).toContain("Investimento");
    expect(html).toContain('value="Despesas com Pessoal" selected=""');
    expect(html.match(/Janeiro/g)).toHaveLength(2);
  });

  it("falls back the selection to all groups when the value is missing", () => {
    const html = renderToStaticMarkup(
      <BudgetFilters
        start={0}
        end={0}
        monthOptions={monthOptions}
        dre="Removido"
        dreOptions={["Investimento"]}
        onStartChange={() => undefined}
        onEndChange={() => undefined}
        onDreChange={() => undefined}
      />,
    );

    expect(html).toContain('<option value="all" selected="">Todos os grupos</option>');
  });
});
