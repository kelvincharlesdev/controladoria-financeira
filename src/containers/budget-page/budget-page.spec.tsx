import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TestAppProvider } from "../../../tests/helpers/test-app-provider";
import { formatCurrency } from "@/core/format";

import { BudgetPage } from "./budget-page";

function renderPage(): string {
  return renderToStaticMarkup(
    <TestAppProvider>
      <BudgetPage />
    </TestAppProvider>,
  );
}

describe("BudgetPage", () => {
  it("renders the legacy Orçamento x Realizado screen with seed data", () => {
    const html = renderPage();

    expect(html).toContain("Orçamento x realizado");
    expect(html).toContain("Período inicial");
    expect(html).toContain("Período final");
    expect(html).toContain("Grupo Omie");
    expect(html).toContain("Orçamento acumulado");
    expect(html).toContain("Realizado acumulado");
    expect(html).toContain("Desvio acumulado");
    expect(html).toContain("Folga do último mês");
    expect(html).toContain(formatCurrency(40200));
    expect(html).toContain(formatCurrency(39600));
    expect(html).toContain("Orçamento e realizado por mês");
    expect(html).toContain("Análise dos desvios");
    expect(html).toContain("Onde agir primeiro");
    expect(html).toContain("Execução orçamentária por Grupo Omie");
    expect(html).toContain("Despesas com Pessoal");
  });

  it("hides the open-month projection for the multi-month default range", () => {
    const html = renderPage();

    expect(html).not.toContain("Projeção linear do mês em andamento");
  });

  it("does not render the placeholder content", () => {
    const html = renderPage();

    expect(html).not.toContain("Análise em migração");
    expect(html).not.toContain("Nenhum indicador é exibido");
  });
});
