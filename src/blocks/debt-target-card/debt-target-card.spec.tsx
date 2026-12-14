import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtTargetCard } from "./debt-target-card";

describe("DebtTargetCard", () => {
  it("renders the legacy target references and note", () => {
    const html = renderToStaticMarkup(<DebtTargetCard />);

    expect(html).toContain("Qual é a nossa meta?");
    expect(html).toContain("Referências gerenciais iniciais");
    expect(html).toContain("Pressão sobre empréstimos");
    expect(html).toContain("≤ 5%");
    expect(html).toContain("Cobertura da dívida");
    expect(html).toContain("≥ 1,20x");
    expect(html).toContain("limites gerenciais preliminares para a Kímika");
  });
});
