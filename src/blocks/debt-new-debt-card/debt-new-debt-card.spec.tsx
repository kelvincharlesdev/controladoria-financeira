import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtNewDebtCard } from "./debt-new-debt-card";

describe("DebtNewDebtCard", () => {
  it("renders the eligible verdict", () => {
    const html = renderToStaticMarkup(
      <DebtNewDebtCard
        allowed
        headline="SIM, para avaliar uma nova operação"
        copy="Os indicadores atuais atingem as metas gerenciais."
      />,
    );

    expect(html).toContain("Podemos pegar mais empréstimos?");
    expect(html).toContain("SIM, para avaliar uma nova operação");
    expect(html).toContain("#16856b");
    expect(html).toContain("Condição para contratar");
  });

  it("renders the ineligible verdict", () => {
    const html = renderToStaticMarkup(
      <DebtNewDebtCard
        allowed={false}
        headline="NÃO, neste momento"
        copy="Os indicadores atuais não atendem simultaneamente às metas."
      />,
    );

    expect(html).toContain("NÃO, neste momento");
    expect(html).toContain("#b42318");
    expect(html).toContain("Simular a nova parcela com todas as dívidas existentes");
  });
});
