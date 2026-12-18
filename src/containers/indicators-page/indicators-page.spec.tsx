import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TestAppProvider } from "../../../tests/helpers/test-app-provider";

import { IndicatorsPage } from "./indicators-page";

function renderPage(): string {
  return renderToStaticMarkup(
    <TestAppProvider>
      <IndicatorsPage />
    </TestAppProvider>,
  );
}

describe("IndicatorsPage", () => {
  it("renders the legacy Indicadores screen with seed data", () => {
    const html = renderPage();

    expect(html).toContain("Indicadores financeiros");
    expect(html).toContain("Visão executiva da operação, investimentos, pressão sobre empréstimos");
    expect(html).toContain("Liquidez e solvência");
    expect(html).toContain("Liquidez Corrente");
    expect(html).toContain("Liquidez Seca");
    expect(html).toContain("Liquidez Imediata");
    expect(html).toContain("Liquidez Geral");
    expect(html).toContain("Grau de Solvência");
    expect(html).toContain("150,00%");
    expect(html).toContain("Indicador no gráfico");
    expect(html).toContain("Janela semanal");
  });

  it("renders the trend, insights, and history panels", () => {
    const html = renderPage();

    expect(html).toContain("Evolução semanal");
    expect(html).toContain("Análise gerencial");
    expect(html).toContain("Histórico dos indicadores");
    expect(html).toContain("Semanal");
    expect(html).toContain("Mensal");
    expect(html).toContain("jun./2026");
  });

  it("renders the managerial panel with the month filter", () => {
    const html = renderPage();

    expect(html).toContain("Indicadores gerenciais");
    expect(html).toContain("Mês analisado");
    expect(html).toContain("Pressão dos investimentos");
    expect(html).toContain("Pressão sobre empréstimos");
    expect(html).toContain("Pressões sobre o faturamento");
    expect(html).toContain("Leitura para decisão");
  });

  it("does not render the placeholder content", () => {
    const html = renderPage();

    expect(html).not.toContain("Análise em migração");
    expect(html).not.toContain("Nenhum indicador é exibido");
  });
});
