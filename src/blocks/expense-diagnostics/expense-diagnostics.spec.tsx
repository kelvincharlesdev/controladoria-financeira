import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ExpenseDiagnostics, buildExpenseDiagnosticContent } from "./expense-diagnostics";
import type { ExpenseDiagnosticItem } from "./expense-diagnostics";

const seed: ExpenseDiagnosticItem[] = [
  { kind: "latest-change", level: "warning", change: 40 / 6660, partial: false },
  { kind: "trend", level: "good", trend: 0.018 },
  {
    kind: "concentration",
    level: "warning",
    categories: ["Salários", "Aluguel", "Juros sobre Empréstimos"],
    share: 38250 / 39600,
  },
  {
    kind: "volatility",
    level: "warning",
    volatilityCategory: "Veículos",
    volatilityRatio: 25 / 225,
  },
];

describe("buildExpenseDiagnosticContent", () => {
  it("builds the legacy sentences", () => {
    const contents = seed.map((item) => buildExpenseDiagnosticContent(item));

    expect(contents[0].title).toBe("Último mês pressionou o fechamento");
    expect(contents[0].text).toBe("A variação mensal foi de 0,6%.");
    expect(contents[1].title).toBe("Tendência geral sem aceleração relevante");
    expect(contents[1].text).toContain("1,8% de variação");
    expect(contents[2].title).toBe("Concentração das três maiores categorias");
    expect(contents[2].text).toContain(
      "Salários, Aluguel, Juros sobre Empréstimos representam 96,6%",
    );
    expect(contents[3].title).toBe("Veículos apresenta volatilidade");
    expect(contents[3].text).toContain("11,1% acima da média da categoria");
  });

  it("appends the partial reading note", () => {
    const content = buildExpenseDiagnosticContent({
      kind: "latest-change",
      level: "warning",
      change: 0.02,
      partial: true,
    });

    expect(content.text).toBe("A variação mensal foi de 2,0% (mês em andamento; leitura parcial).");
  });
});

describe("ExpenseDiagnostics", () => {
  it("renders the legacy panel", () => {
    const html = renderToStaticMarkup(<ExpenseDiagnostics insights={seed} />);

    expect(html).toContain("Diagnóstico de custos");
    expect(html).toContain("Tendências, picos e oportunidades de revisão.");
    expect(html).toContain("Último mês pressionou o fechamento");
    expect(html).toContain("Veículos apresenta volatilidade");
  });
});
