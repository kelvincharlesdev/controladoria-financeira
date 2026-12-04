import { describe, expect, it } from "vitest";

import {
  SYNTHETIC_IMPORT_FILE,
  SYNTHETIC_IMPORT_OPTIONS,
  buildDebtMismatchWorkbook,
  buildDebtWorkbook,
  buildIncompleteWorkbook,
  buildSyntheticWorkbook,
  workbookBytes,
} from "../../../tests/helpers/import-workbook";

import { importWorkbooks } from "./orchestrate";

function input(workbook: ReturnType<typeof buildSyntheticWorkbook>) {
  return [{ name: SYNTHETIC_IMPORT_FILE, data: workbookBytes(workbook) }];
}

describe("importWorkbooks", () => {
  it("merges, validates, and exposes deterministic metadata", () => {
    const result = importWorkbooks(input(buildSyntheticWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.activeMonths).toEqual(["Janeiro", "Fevereiro"]);
    expect(result.data.expenseGroups).toHaveLength(2);
    expect(result.data.budgetGroups).toHaveLength(2);
    expect(result.data.budgetGroups[1]).toMatchObject({
      category: "Administrativas",
      budget: Array(12).fill(0),
      annualBudget: 0,
    });
    expect(result.data.delinquency).toHaveLength(1);
    expect(result.data.debtProjection?.institutions).toHaveLength(5);
    expect(result.data.dataQuality.source).toEqual(["planilha-20260115.xlsx"]);
    expect(result.data.dataQuality.baseCutoffDate).toBe("2026-01-15");
    expect(result.data.dataQuality.audit).toMatchObject({
      expenseRows: 2,
      budgetRows: 1,
      revenueMonths: ["Janeiro", "Fevereiro"],
      revenueChannels: ["Atacado", "Marketplace"],
      indicatorLastDate: "2026-02-28",
      revenueLayout: "monthly-matrix-with-goals-v2",
    });

    const messages = result.warnings.map((warning) => warning.message);
    expect(messages).toContain("Soma por categoria: 1 linha(s) inválida(s) foram descartadas.");
    expect(messages.some((message) => message.startsWith("Faturamento Janeiro"))).toBe(true);
  });

  it("uses an explicit cutoff when provided", () => {
    const result = importWorkbooks(input(buildSyntheticWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
      cutoff: "2026-02-10",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.dataQuality.baseCutoffDate).toBe("2026-02-10");
  });

  it("falls back to the import time when filenames have no date", () => {
    const workbook = buildSyntheticWorkbook();
    const result = importWorkbooks([{ name: "planilha.xlsx", data: workbookBytes(workbook) }], {
      ...SYNTHETIC_IMPORT_OPTIONS,
      now: "2026-02-01T12:00:00.000Z",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.dataQuality.baseCutoffDate).toBe("2026-02-01");
  });

  it("merges debt from a second workbook and tracks both sources", () => {
    const result = importWorkbooks(
      [
        {
          name: SYNTHETIC_IMPORT_FILE,
          data: workbookBytes(buildSyntheticWorkbook()),
        },
        {
          name: "dividas-20260220.xlsx",
          data: workbookBytes(buildDebtWorkbook()),
        },
      ],
      { ...SYNTHETIC_IMPORT_OPTIONS },
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.dataQuality.source).toEqual([
      "planilha-20260115.xlsx",
      "dividas-20260220.xlsx",
    ]);
    expect(result.data.dataQuality.baseCutoffDate).toBe("2026-02-20");
    expect(result.data.debtProjection?.months).toHaveLength(1);
    expect(result.data.debtProjection?.months[0]?.month).toBe("2026-04");
    expect(result.data.debtProjection?.months[0]?.total).toBe(20);
    expect(result.warnings.some((warning) => warning.message.includes("não encontrada"))).toBe(
      false,
    );
  });

  it("rejects unreadable workbook bytes without partial data", () => {
    const result = importWorkbooks([{ name: "corrompida.xlsx", data: new ArrayBuffer(0) }], {
      ...SYNTHETIC_IMPORT_OPTIONS,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.code).toBe("workbook-unreadable");
  });

  it("rejects invalid options", () => {
    const result = importWorkbooks(input(buildSyntheticWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
      now: "",
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.code).toBe("invalid-options");
  });

  it("returns errors and no data when required sheets are missing", () => {
    const result = importWorkbooks(input(buildIncompleteWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("returns parse errors without exposing partial data", () => {
    const result = importWorkbooks(input(buildDebtMismatchWorkbook()), {
      ...SYNTHETIC_IMPORT_OPTIONS,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.code).toBe("debt-total-mismatch");
  });
});
