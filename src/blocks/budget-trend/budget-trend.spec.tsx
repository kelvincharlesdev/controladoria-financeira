import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BudgetTrend } from "./budget-trend";

describe("BudgetTrend", () => {
  it("renders the monthly panel and the budget-vs-actual chart", () => {
    const html = renderToStaticMarkup(
      <BudgetTrend months={["Janeiro", "Fevereiro"]} actual={[950, 1200]} budget={[1000, 1100]} />,
    );

    expect(html).toContain("Orçamento e realizado por mês");
    expect(html).toContain("Desvio absoluto e comportamento de execução mensal.");
    expect(html).toContain(
      'aria-label="Orçamento x realizado — valor mensal planejado e despesa realizada"',
    );
    expect(html).toContain("Valor orçado e despesa realizada por mês no período selecionado.");
  });
});
