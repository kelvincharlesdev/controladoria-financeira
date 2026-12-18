import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";
import { TestAppProvider } from "../../../tests/helpers/test-app-provider";

import { HomePage } from "./home-page";

function renderHome(): string {
  return renderToStaticMarkup(
    <TestAppProvider>
      <HomePage />
    </TestAppProvider>,
  );
}

describe("HomePage", () => {
  it("renders the legacy Início panels", () => {
    const html = renderHome();

    expect(html).toContain("Período de análise");
    expect(html).toContain("Receita Líquida");
    expect(html).toContain("Despesas Totais");
    expect(html).toContain("Resultado Operacional");
    expect(html).toContain("Margem Operacional");
    expect(html).toContain("Faturamento x Despesas");
    expect(html).toContain("Orçamento x Realizado");
    expect(html).toContain("Indicadores Financeiros");
    expect(html).toContain("Inadimplência Revendedores");
  });

  it("renders the seed KPI values", () => {
    const html = renderHome();

    expect(html).toContain(formatCurrency(75000));
    expect(html).toContain(formatCurrency(39600));
    expect(html).toContain(formatCurrency(35400));
    expect(html).toContain(formatPercent(0.472));
    expect(html).toContain("6 mês(es) selecionado(s)");
  });

  it("renders the three labeled charts", () => {
    const html = renderHome();

    expect(html).toContain('aria-label="Faturamento x Despesas — evolução mensal em reais"');
    expect(html).toContain('aria-label="Orçamento x Realizado — evolução mensal em reais"');
    expect(html).toContain(
      'aria-label="Inadimplência Revendedores — percentual devolvido e valor financeiro por mês"',
    );
  });

  it("does not render the placeholder", () => {
    const html = renderHome();

    expect(html).not.toContain("Análise em migração");
  });
});
