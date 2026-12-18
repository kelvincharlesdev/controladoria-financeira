import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("renders pt-BR onboarding copy and the action slot", () => {
    const html = renderToStaticMarkup(
      <EmptyState action={<button type="button">Importar planilhas</button>} />,
    );

    expect(html).toContain("Nenhuma base importada");
    expect(html).toContain("Importe as planilhas de fechamento");
    expect(html).toContain("Os dados ficam salvos apenas neste navegador.");
    expect(html).toContain("Importar planilhas");
  });
});
