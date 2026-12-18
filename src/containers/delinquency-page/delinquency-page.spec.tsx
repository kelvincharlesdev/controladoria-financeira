import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TestAppProvider } from "../../../tests/helpers/test-app-provider";
import { formatCurrency, formatPercent } from "@/core/format";

import { DelinquencyPage } from "./delinquency-page";

function renderPage(): string {
  return renderToStaticMarkup(
    <TestAppProvider>
      <DelinquencyPage />
    </TestAppProvider>,
  );
}

describe("DelinquencyPage", () => {
  it("renders the legacy page heading and filters", () => {
    const html = renderPage();

    expect(html).toContain("Cheques devolvidos");
    expect(html).toContain(
      "Visão histórica de volume depositado, devoluções, reincidência e concentração por credor. Os alertas priorizam impacto financeiro e deterioração recente.",
    );
    expect(html).toContain("Filtros de inadimplência");
    expect(html).toContain("Período inicial");
    expect(html).toContain("Faixa de risco");
    expect((html.match(/<select/g) ?? []).length).toBe(4);
    expect(html).toContain("Janeiro");
    expect(html).toContain("Fevereiro");
    expect(html).not.toContain("Março");
  });

  it("renders the seed KPIs, charts, insights, and ranking", () => {
    const html = renderPage();

    expect(html).toContain("Total depositado");
    expect(html).toContain(formatCurrency(1800));
    expect(html).toContain("2 meses analisados");
    expect(html).toContain("Total devolvido");
    expect(html).toContain(formatCurrency(30));
    expect(html).toContain(`${formatPercent(30 / 1800)} do volume depositado`);
    expect(html).toContain("Evolução mensal das devoluções");
    expect(html).toContain("Leitura gerencial");
    expect(html).toContain("Concentração de devoluções");
    expect(html).toContain("Ranking de risco");
    expect(html).toContain("Credores reincidentes");
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("Análise em migração");
  });
});
