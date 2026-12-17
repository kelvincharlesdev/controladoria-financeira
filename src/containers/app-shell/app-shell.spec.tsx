import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AppProvider } from "@/containers/app-provider";

import { AppShell } from "./app-shell";
import type { AppTabKey } from "./tabs";

function renderShell(initialKey?: AppTabKey): string {
  return renderToStaticMarkup(
    <AppProvider>
      <AppShell initialKey={initialKey} />
    </AppProvider>,
  );
}

describe("AppShell", () => {
  it("renders the seven legacy targets", () => {
    const html = renderShell();

    for (const label of [
      "Início",
      "Inadimplência",
      "Faturamento x Despesas",
      "Orçamento x Realizado",
      "Indicadores",
      "Gestão do Endividamento",
      "Precificação",
    ]) {
      expect(html).toContain(label);
    }
  });

  it("marks exactly one active target", () => {
    const html = renderShell();
    const activeMatches = html.match(/aria-current="page"/g) ?? [];

    expect(activeMatches).toHaveLength(1);
  });

  it("renders a skip link targeting a focusable main landmark", () => {
    const html = renderShell();

    expect(html).toContain("Pular para o conteúdo");
    expect(html).toContain('href="#main-content"');
    expect(html).toContain('id="main-content"');
    expect(html).toContain('tabindex="-1"');
  });

  it("announces the active screen in a polite live region", () => {
    const html = renderShell("home");

    expect(html).toMatch(
      /<p[^>]*aria-live="polite"[^>]*aria-atomic="true"[^>]*class="sr-only"[^>]*>Início<\/p>/,
    );
  });

  it("renders Gestão do endividamento for the endividamento tab", () => {
    const html = renderShell("endividamento");

    expect(html).toContain("Gestão do endividamento");
    expect(html).toContain("É saudável pagar esse valor?");
    expect(html).toContain("Qual é a nossa meta?");
    expect(html).toContain("Podemos pegar mais empréstimos?");
    expect(html).toContain("Evolução mensal · conforme a base");
    expect(html).toContain("Projeção de parcelas contratadas");
    expect(html).not.toContain("Análise em migração");
  });

  it("renders Indicadores financeiros for the indicadores tab", () => {
    const html = renderShell("indicadores");

    expect(html).toContain("Indicadores financeiros");
    expect(html).toContain("Liquidez e solvência");
    expect(html).toContain("Indicador no gráfico");
    expect(html).toContain("Histórico dos indicadores");
    expect(html).toContain("Indicadores gerenciais");
    expect(html).not.toContain("Análise em migração");
  });

  it("renders Orçamento x Realizado for the orcamento tab", () => {
    const html = renderShell("orcamento");

    expect(html).toContain("Orçamento x realizado");
    expect(html).toContain("Período inicial");
    expect(html).toContain("Grupo Omie");
    expect(html).toContain("Orçamento acumulado");
    expect(html).toContain("Orçamento e realizado por mês");
    expect(html).toContain("Execução orçamentária por Grupo Omie");
    expect(html).not.toContain("Análise em migração");
  });

  it("renders Início for the home tab", () => {
    const html = renderShell("home");

    expect(html).toContain("Período de análise");
    expect(html).toContain("Receita Líquida");
    expect(html).toContain("Indicadores Financeiros");
    expect(html).not.toContain("Análise em migração");
  });

  it("renders Cheques devolvidos for the delinquency tab", () => {
    const html = renderShell("cheques");

    expect(html).toContain("Cheques devolvidos");
    expect(html).toContain(
      "Visão histórica de volume depositado, devoluções, reincidência e concentração por credor.",
    );
    expect(html).toContain("Filtros de inadimplência");
    expect(html).toContain("Total depositado");
    expect(html).toContain("Evolução mensal das devoluções");
    expect(html).toContain("Concentração de devoluções");
    expect(html).toContain("Ranking de risco");
    expect(html).not.toContain("Análise em migração");
  });

  it("renders Faturamento X Despesas for the despesas tab", () => {
    const html = renderShell("despesas");

    expect(html).toContain("Faturamento X Despesas");
    expect(html).toContain("Período inicial");
    expect(html).toContain("Grupo Omie");
    expect(html).toContain("Faturamento acumulado");
    expect(html).toContain("Projeção de faturamento — histórico e realizado");
    expect(html).not.toContain("Análise em migração");
  });

  it("renders the base summary", () => {
    const html = renderShell();

    expect(html).toContain("Base ativa");
    expect(html).toContain("base-sintetica.xlsx");
  });

  it("renders the import trigger without an HTML export control", () => {
    const html = renderShell();

    expect(html).toContain("Importar planilhas");
    expect(html).not.toContain("Baixar HTML revisado");
    expect(html).not.toContain("Redefinir");
  });
});
