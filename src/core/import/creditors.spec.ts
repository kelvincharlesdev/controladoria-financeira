import { describe, expect, it } from "vitest";

import {
  DEFAULT_CREDITOR_ALIASES,
  canonicalCreditorName,
  consolidateCreditorRows,
} from "./creditors";

describe("canonicalCreditorName", () => {
  it("maps known aliases to their canonical names", () => {
    expect(canonicalCreditorName("fornecedor alfa")).toBe("Fornecedor Alfa");
    expect(canonicalCreditorName("  ALFA COMERCIO ")).toBe("Fornecedor Alfa");
  });

  it("keeps unknown names as trimmed text", () => {
    expect(canonicalCreditorName("  Credor Novo  ")).toBe("Credor Novo");
  });
});

describe("DEFAULT_CREDITOR_ALIASES", () => {
  it("ships only synthetic placeholder entries", () => {
    expect([...DEFAULT_CREDITOR_ALIASES.entries()]).toEqual([
      ["fornecedor alfa", "Fornecedor Alfa"],
      ["alfa comercio", "Fornecedor Alfa"],
      ["fornecedor beta", "Fornecedor Beta"],
    ]);
  });
});

describe("consolidateCreditorRows", () => {
  it("sums rows that share a canonical name", () => {
    expect(
      consolidateCreditorRows([
        { name: "fornecedor alfa", deposited: 10, returned: 1 },
        { name: "alfa comercio", deposited: 5, returned: 2 },
      ]),
    ).toEqual([{ name: "Fornecedor Alfa", deposited: 15, returned: 3 }]);
  });

  it("drops rows without a usable name", () => {
    expect(consolidateCreditorRows([{ name: "  ", deposited: 10, returned: 0 }])).toEqual([]);
  });
});
