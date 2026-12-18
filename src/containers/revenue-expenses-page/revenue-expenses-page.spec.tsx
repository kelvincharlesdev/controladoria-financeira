import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TestAppProvider } from "../../../tests/helpers/test-app-provider";
import { formatCurrency, formatCurrencyDetailed, formatPercent } from "@/core/format";

import { RevenueExpensesPage } from "./revenue-expenses-page";

function renderPage(): string {
  return renderToStaticMarkup(
    <TestAppProvider>
      <RevenueExpensesPage />
    </TestAppProvider>,
  );
}

describe("RevenueExpensesPage", () => {
  it("renders the legacy heading and filters", () => {
    const html = renderPage();

    expect(html).toContain("Faturamento X Despesas");
    expect(html).toContain(
      "Visão executiva do faturamento e das despesas, com resultado acumulado, eficiência, evolução mensal e concentração dos gastos.",
    );
    expect(html).toContain("Período inicial");
    expect(html).toContain("Período final");
    expect(html).toContain("Grupo Omie");
    expect(html).toContain("Todos os grupos");
    expect((html.match(/<select/g) ?? []).length).toBe(3);
    expect(html).toContain("Janeiro");
    expect(html).toContain("Junho");
  });

  it("renders the seed executive KPIs", () => {
    const html = renderPage();

    expect(html).toContain("Faturamento acumulado");
    expect(html).toContain(formatCurrency(75000));
    expect(html).toContain("Despesa realizada");
    expect(html).toContain(formatCurrency(39600));
    expect(html).toContain("Resultado operacional gerencial");
    expect(html).toContain(formatCurrency(35400));
    expect(html).toContain("Eficiência");
    expect(html).toContain(formatPercent(0.472));
  });

  it("renders the comparison panel, channels, diagnostics, and equilibrium", () => {
    const html = renderPage();

    expect(html).toContain("Faturamento X Despesas");
    expect(html).toContain("Resultado do último mês");
    expect(html).toContain("Eficiência acumulada positiva");
    expect(html).toContain("Eficiência acumulada de 47,2%");
    expect(html).toContain("Despesas sobre faturamento");
    expect(html).toContain(formatCurrencyDetailed(10000));
    expect(html).toContain("Desempenho dos canais");
    expect(html).toContain("Canal Sintético");
    expect(html).toContain(formatCurrencyDetailed(61500));
    expect(html).toContain("Evolução das despesas");
    expect(html).toContain("Diagnóstico de custos");
    expect(html).toContain("Último mês pressionou o fechamento");
    expect(html).toContain("Veículos apresenta volatilidade");
    expect(html).toContain("Projeção de faturamento — histórico e realizado");
    expect(html).toContain("Faturamento realizado — Janeiro");
    expect(html).not.toContain("Análise em migração");
  });
});
