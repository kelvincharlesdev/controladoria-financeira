import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { TestAppProvider } from "../../../tests/helpers/test-app-provider";
import { AppDataContext } from "@/state/app-data/context";

import { DebtPage } from "./debt-page";

function renderWithoutProjection(): string {
  const data = { ...DEMO_DATA, debtProjection: undefined };

  return renderToStaticMarkup(
    <AppDataContext.Provider
      value={{
        data,
        activeMonths: [],
        hydrated: true,
        isEmptyData: false,
        persistenceWarning: false,
        replaceData: () => {},
        dismissPersistenceWarning: () => {},
      }}
    >
      <DebtPage />
    </AppDataContext.Provider>,
  );
}

describe("DebtPage", () => {
  it("renders the consolidated analysis for the seed base", () => {
    const html = renderToStaticMarkup(
      <TestAppProvider>
        <DebtPage />
      </TestAppProvider>,
    );

    expect(html).toContain("Gestão do endividamento");
    expect(html).toContain("Janeiro a Junho · conforme base importada");
    expect(html).toContain("Faturamento médio mensal");
    expect(html).toContain("Serviço médio mensal da dívida");
    expect(html).toContain("Pressão consolidada do período");
    expect(html).toContain("Sem base");
    expect(html).toContain("É saudável pagar esse valor?");
    expect(html).toContain("Qual é a nossa meta?");
    expect(html).toContain("Podemos pegar mais empréstimos?");
    expect(html).toContain("Evolução mensal · conforme a base");
    expect(html).toContain("Como interpretar:");
    expect(html).not.toContain("Análise em migração");
  });

  it("renders the projection section with the legacy subtitle and tables", () => {
    const html = renderToStaticMarkup(
      <TestAppProvider>
        <DebtPage />
      </TestAppProvider>,
    );

    expect(html).toContain("Projeção de parcelas contratadas");
    expect(html).toContain(
      "Evolução dos compromissos financeiros previstos de novembro/2026 a janeiro/2030.",
    );
    expect(html).toContain("Total de parcelas futuras");
    expect(html).toContain("Evolução do comprometimento mensal");
    expect(html).toContain("Total de parcelas projetadas por instituição");
    expect(html).toContain("Resumo anual");
    expect(html).toContain("Exposição por instituição");
    expect(html).toContain("Fluxo mensal detalhado");
    expect(html).toContain("Total mensal");
    expect(html).toContain("Critério de análise:");
  });

  it("keeps the analysis and shows an empty projection note when absent", () => {
    const html = renderWithoutProjection();

    expect(html).toContain("Gestão do endividamento");
    expect(html).toContain("É saudável pagar esse valor?");
    expect(html).toContain("Projeção de parcelas contratadas");
    expect(html).toContain("Projeção de parcelas indisponível");
    expect(html).not.toContain("Total de parcelas futuras");
    expect(html).not.toContain("Evolução do comprometimento mensal");
    expect(html).not.toContain("Resumo anual");
    expect(html).not.toContain("Fluxo mensal detalhado");
  });
});
