import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtHealthCard } from "./debt-health-card";

describe("DebtHealthCard", () => {
  it("renders the healthy verdict and averages", () => {
    const html = renderToStaticMarkup(
      <DebtHealthCard
        subtitle="Análise consolidada dos meses fechados até Novembro"
        tone="green"
        healthy
        headline="SIM — pagamento em faixa saudável"
        copy="A pressão consolidada é 4,0%, dentro da meta de até 5%."
        averages={{ debtService: "R$ 223.291", revenue: "R$ 1.710.612" }}
      />,
    );

    expect(html).toContain("É saudável pagar esse valor?");
    expect(html).toContain("SIM — pagamento em faixa saudável");
    expect(html).toContain("#16856b");
    expect(html).toContain("Média mensal do serviço da dívida:");
    expect(html).toContain("R$ 223.291");
    expect(html).toContain("R$ 1.710.612");
  });

  it("renders the warning border with the negative verdict", () => {
    const html = renderToStaticMarkup(
      <DebtHealthCard
        subtitle="Análise consolidada dos meses fechados até Novembro"
        tone="yellow"
        healthy={false}
        headline="NÃO — pagamento fora da meta saudável"
        copy="A pressão consolidada é 8,0% (meta: até 5%)."
        averages={{ debtService: "R$ 1", revenue: "R$ 2" }}
      />,
    );

    expect(html).toContain("#d7a928");
    expect(html).toContain("#b42318");
    expect(html).toContain("NÃO — pagamento fora da meta saudável");
  });
});
