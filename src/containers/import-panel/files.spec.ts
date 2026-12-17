import { describe, expect, it } from "vitest";

import {
  MAX_IMPORT_FILE_BYTES,
  MAX_IMPORT_FILES,
  fileSelectionIssue,
  hasSpreadsheetExtension,
} from "./files";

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

describe("fileSelectionIssue", () => {
  const file = (name: string, size = 1) => ({ name, size });

  it("accepts a valid selection within limits", () => {
    expect(fileSelectionIssue([file("fechamento.xlsx")])).toBeNull();
    expect(fileSelectionIssue([file("limite.xlsx", MAX_IMPORT_FILE_BYTES)])).toBeNull();
  });

  it("rejects invalid extensions first", () => {
    expect(fileSelectionIssue([file("fechamento.csv")])).toBe("invalid-extension");
  });

  it("rejects more files than allowed", () => {
    const files = Array.from({ length: MAX_IMPORT_FILES + 1 }, (_, index) =>
      file(`fechamento-${index}.xlsx`),
    );

    expect(fileSelectionIssue(files)).toBe("too-many");
  });

  it("rejects files above the byte limit", () => {
    expect(fileSelectionIssue([file("grande.xlsx", MAX_IMPORT_FILE_BYTES + 1)])).toBe("too-large");
  });
});
