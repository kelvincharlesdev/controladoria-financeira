import { describe, expect, it } from "vitest";

import { hasSpreadsheetExtension } from "./files";

describe("hasSpreadsheetExtension", () => {
  it("accepts xlsx and xls names case-insensitively", () => {
    expect(hasSpreadsheetExtension("fechamento.xlsx")).toBe(true);
    expect(hasSpreadsheetExtension("fechamento.XLS")).toBe(true);
    expect(hasSpreadsheetExtension(" fechamento.xls ")).toBe(true);
  });

  it("rejects other files", () => {
    expect(hasSpreadsheetExtension("fechamento.csv")).toBe(false);
    expect(hasSpreadsheetExtension("fechamento")).toBe(false);
    expect(hasSpreadsheetExtension("fechamento.xlsx.pdf")).toBe(false);
  });
});
