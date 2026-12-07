import { describe, expect, it } from "vitest";

import { buildSuccessMessage } from "./messages";

describe("buildSuccessMessage", () => {
  it("reports the warning count and last active month", () => {
    expect(buildSuccessMessage(2, "Novembro")).toBe(
      "Dashboard atualizado até Novembro com 2 ponto(s) de atenção na validação cruzada.",
    );
  });

  it("reports a clean import without a warning count", () => {
    expect(buildSuccessMessage(0, "Março")).toBe(
      "Planilha validada e dashboard atualizado até Março.",
    );
  });
});
