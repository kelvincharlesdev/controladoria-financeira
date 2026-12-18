import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import type { AppDataQuality } from "@/types";

import { buildBaseSummary } from "./summary";

describe("buildBaseSummary", () => {
  it("builds the legacy base summary", () => {
    const summary = buildBaseSummary(DEMO_DATA.dataQuality, ["Janeiro", "Fevereiro", "Março"]);

    expect(summary.source).toBe("base-sintetica.xlsx");
    expect(summary.updatedAt).toBe("31/12/2025, 21:00");
    expect(summary.lastMonth).toBe("Março");
    expect(summary.warningCount).toBe(0);
    expect(summary.warningLabel).toBeNull();
    expect(summary.warningText).toBe("Validação estrutural sem alertas relevantes.");
  });

  it("reports the warning count", () => {
    const dataQuality: AppDataQuality = {
      ...DEMO_DATA.dataQuality,
      warnings: ["A", "B"],
    };
    const summary = buildBaseSummary(dataQuality, ["Janeiro"]);

    expect(summary.warningCount).toBe(2);
    expect(summary.warningLabel).toBe("2 validação(ões) gerencial(is)");
    expect(summary.warningText).toContain("registrada(s)");
  });

  it("falls back when metadata is missing", () => {
    const dataQuality = {
      ...DEMO_DATA.dataQuality,
      source: [],
      importedAt: null,
      audit: null,
      baseCutoffDate: null,
    } as AppDataQuality;

    const summary = buildBaseSummary(dataQuality, []);

    expect(summary.source).toBe("base incorporada");
    expect(summary.updatedAt).toBe("data não informada");
    expect(summary.lastMonth).toBe("Janeiro");
  });
});
