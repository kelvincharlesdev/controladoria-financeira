import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import { EMPTY_APP_DATA, isEmptyAppData } from "@/core/empty-data";
import type { AppData } from "@/types";

import { encodeEnvelope } from "./envelope";
import { restoreAppData } from "./restore";

function seededRevenue(
  value: number,
  importedAt: string | null = DEMO_DATA.dataQuality.importedAt,
): AppData {
  const data = structuredClone(DEMO_DATA);
  data.revenue.totals[0] = { ...data.revenue.totals[0], revenue: value };
  data.dataQuality.importedAt = importedAt;

  return data;
}

function legacyEnvelope(importedAt = "2026-03-01T00:00:00.000Z") {
  const { revenue, delinquency, ...rest } = DEMO_DATA;

  return JSON.stringify({
    savedAt: importedAt,
    sourceImportedAt: importedAt,
    data: {
      ...rest,
      faturamento: revenue,
      cheques: delinquency.map((month) => ({
        month: month.month,
        creditors: month.creditors.map((creditor) => [
          creditor.name,
          creditor.deposited,
          creditor.returned,
        ]),
      })),
    },
  });
}

describe("restoreAppData", () => {
  it("uses a valid v12 payload", () => {
    const saved = seededRevenue(999, "2026-03-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2026-03-01T00:00:00.000Z"),
    });

    expect(result.source).toBe("v12");
    expect(result.data.revenue.totals[0]?.revenue).toBe(999);
  });

  it("restores a saved payload even with an older timestamp", () => {
    const saved = seededRevenue(555, "2025-12-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2025-12-01T00:00:00.000Z"),
    });

    expect(result.source).toBe("v12");
    expect(result.data.revenue.totals[0]?.revenue).toBe(555);
  });

  it("treats unparseable timestamps as zero", () => {
    const saved = seededRevenue(555, "2026-01-01T00:00:00.000Z");
    const raw = JSON.stringify({
      savedAt: "not a date",
      sourceImportedAt: null,
      data: saved,
    });
    const result = restoreAppData({ v12: raw });

    expect(result.source).toBe("v12");
    expect(result.data.revenue.totals[0]?.revenue).toBe(555);
  });

  it("prefers a newer v11 payload over an older v12 payload", () => {
    const saved = seededRevenue(999, "2026-02-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2026-02-01T00:00:00.000Z"),
      v11: legacyEnvelope("2026-04-01T00:00:00.000Z"),
    });

    expect(result.source).toBe("v11");
  });

  it("prefers v12 when both saved keys have the same time", () => {
    const saved = seededRevenue(999, "2026-03-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2026-03-01T00:00:00.000Z"),
      v11: legacyEnvelope("2026-03-01T00:00:00.000Z"),
    });

    expect(result.source).toBe("v12");
  });

  it("falls back to a valid v11 payload when v12 is invalid", () => {
    const result = restoreAppData({
      v12: "not json",
      v11: legacyEnvelope(),
    });

    expect(result.source).toBe("v11");
    expect(result.data.revenue.totals).toEqual(DEMO_DATA.revenue.totals);
  });

  it("ignores empty stored candidates", () => {
    const emptyEnvelope = encodeEnvelope(EMPTY_APP_DATA, "2026-06-01T00:00:00.000Z");
    const result = restoreAppData({ v12: emptyEnvelope, v11: legacyEnvelope() });

    expect(result.source).toBe("v11");
    expect(isEmptyAppData(result.data)).toBe(false);
  });

  it("falls back to empty data when both storage keys are unusable", () => {
    const result = restoreAppData({ v12: "not json", v11: "{}" });

    expect(result.source).toBe("empty");
    expect(result.data).toEqual(EMPTY_APP_DATA);
    expect(isEmptyAppData(result.data)).toBe(true);
  });

  it("falls back to empty data when the only stored payload is empty", () => {
    const emptyEnvelope = encodeEnvelope(EMPTY_APP_DATA, "2026-06-01T00:00:00.000Z");
    const result = restoreAppData({ v12: emptyEnvelope });

    expect(result.source).toBe("empty");
    expect(result.data).toEqual(EMPTY_APP_DATA);
  });
});
