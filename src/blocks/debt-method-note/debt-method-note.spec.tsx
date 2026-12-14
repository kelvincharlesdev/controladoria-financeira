import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtMethodNote } from "./debt-method-note";

describe("DebtMethodNote", () => {
  it("renders the legacy method note", () => {
    const html = renderToStaticMarkup(
      <DebtMethodNote note="A pressão consolidada é calculada pelo serviço total da dívida." />,
    );

    expect(html).toContain("Como interpretar:");
    expect(html).toContain("A pressão consolidada é calculada pelo serviço total da dívida.");
  });
});
