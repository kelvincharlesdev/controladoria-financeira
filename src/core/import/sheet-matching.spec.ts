import { describe, expect, it } from "vitest";

import { findSheet, sheetKey } from "./sheet-matching";

describe("findSheet", () => {
  it("matches an exact normalized name", () => {
    expect(findSheet(["SOMA POR CATEGORIA"], "Soma por categoria")).toBe(
      "SOMA POR CATEGORIA",
    );
  });

  it("ignores punctuation, accents, and connectives", () => {
    expect(findSheet(["Gestão de Endividamento"], "Gestao de Endividamento")).toBe(
      "Gestão de Endividamento",
    );
    expect(findSheet(["Soma por Categoria"], "Soma por categoria")).toBe(
      "Soma por Categoria",
    );
    expect(sheetKey("Orçamentos (2026)")).toBe("orcamentos 2026");
  });

  it("falls back to an inclusion match", () => {
    expect(findSheet(["Faturamento por Canal de Venda 2026"], "Faturamento por Canal de Venda")).toBe(
      "Faturamento por Canal de Venda 2026",
    );
  });

  it("returns null when nothing matches", () => {
    expect(findSheet(["Indicadores"], "Orçamentos")).toBeNull();
  });
});
