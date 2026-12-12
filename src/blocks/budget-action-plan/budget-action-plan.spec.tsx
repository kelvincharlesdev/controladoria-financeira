import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";

import {
  BudgetActionPlan,
  buildBudgetPriorityContent,
  type BudgetPriorityItem,
} from "./budget-action-plan";

const priority: BudgetPriorityItem = {
  category: "Despesas de Vendas e Marketing",
  deviation: 5000,
  execution: 1.02,
  monthsOver: 3,
  monthCount: 4,
  recurring: true,
  level: "warning",
  drivers: [
    { category: "Categoria A", total: 3000 },
    { category: "Categoria B", total: 1200 },
    { category: "Categoria C", total: 800 },
  ],
  suffix: "vendas",
  latestDeviation: -500,
};

describe("buildBudgetPriorityContent", () => {
  it("builds the legacy guidance with drivers, suffix, and latest-month note", () => {
    const content = buildBudgetPriorityContent(priority);

    expect(content.title).toBe(`Despesas de Vendas e Marketing · ${formatCurrency(5000)} acima`);
    expect(content.text).toContain(`${formatPercent(1.02)} de execução`);
    expect(content.text).toContain("3/4 meses acima do orçamento");
    expect(content.text).toContain("pressão recorrente");
    expect(content.text).toContain(
      `Categoria A (${formatCurrency(3000)}), Categoria B (${formatCurrency(
        1200,
      )}), Categoria C (${formatCurrency(800)})`,
    );
    expect(content.text).toContain("A comissão agora possui orçamento próprio");
    expect(content.text).toContain(
      `No último mês, porém, o grupo ficou ${formatCurrency(500)} abaixo do orçamento.`,
    );
  });

  it("omits the latest note when the latest month is over budget", () => {
    const content = buildBudgetPriorityContent({ ...priority, latestDeviation: 1000 });

    expect(content.text).not.toContain("No último mês, porém");
  });
});

describe("BudgetActionPlan", () => {
  it("renders the prioritized action cards", () => {
    const html = renderToStaticMarkup(<BudgetActionPlan priorities={[priority]} />);

    expect(html).toContain("Onde agir primeiro");
    expect(html).toContain("1. Despesas de Vendas e Marketing");
    expect(html).toContain("pressão recorrente");
    expect(html).toContain("border-amber-200");
  });

  it("renders the no-overrun insight when there are no priorities", () => {
    const html = renderToStaticMarkup(<BudgetActionPlan priorities={[]} />);

    expect(html).toContain("Nenhum Grupo Omie acima do orçamento no período");
    expect(html).toContain("Mantenha o acompanhamento das categorias");
  });
});
