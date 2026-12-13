import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ManagerialInsights } from "./managerial-insights";

const insights = [
  {
    level: "warning" as const,
    title: "Pressão dos investimentos aumentou",
    text: "Outubro: 7,6% → Novembro: 28,1% (+20,6% pontos percentuais).",
  },
  {
    level: "critical" as const,
    title: "Leitura da dívida inclui o Rotativo",
    text: "Serviço da dívida em Novembro.",
  },
];

describe("ManagerialInsights", () => {
  it("renders the decision panel and cards", () => {
    const html = renderToStaticMarkup(<ManagerialInsights insights={insights} />);

    expect(html).toContain("Leitura para decisão");
    expect(html).toContain("Diagnóstico automático com base nos dados atualmente disponíveis.");
    expect(html).toContain("Pressão dos investimentos aumentou");
    expect(html).toContain("Leitura da dívida inclui o Rotativo");
  });
});
