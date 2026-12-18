import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrencyDetailed } from "@/core/format";
import { TestAppProvider } from "../../../tests/helpers/test-app-provider";

import { PricingPage } from "./pricing-page";

function renderPage(): string {
  return renderToStaticMarkup(
    <TestAppProvider>
      <PricingPage />
    </TestAppProvider>,
  );
}

describe("PricingPage", () => {
  it("renders the legacy pricing sections", () => {
    const html = renderPage();

    expect(html).toContain("Precificação");
    expect(html).toContain("Período de análise");
    expect(html).toContain("Rateio 1 — Mão de Obra");
    expect(html).toContain("Demais Despesas");
    expect(html).toContain("Composição dos Rateios");
    expect(html).not.toContain("Análise em migração");
  });

  it("computes the default April-September totals from the seed", () => {
    const html = renderPage();

    expect(html).toContain(formatCurrencyDetailed(15120));
    expect(html).toContain(formatCurrencyDetailed(4860));
  });
});
