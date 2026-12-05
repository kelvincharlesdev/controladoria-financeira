import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "@/core/seed";
import type { AppData } from "@/types";

import { encodeEnvelope } from "./envelope";
import { restoreAppData } from "./restore";

function seededRevenue(value: number, importedAt = DEMO_DATA.dataQuality.importedAt): AppData {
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
  it("uses a newer v12 payload", () => {
    const saved = seededRevenue(999, "2026-03-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2026-03-01T00:00:00.000Z"),
      seed: DEMO_DATA,
    });

    expect(result.source).toBe("v12");
    expect(result.data.revenue.totals[0]?.revenue).toBe(999);
  });

  it("keeps the saved payload when its time equals the seed", () => {
    const saved = seededRevenue(777);
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2026-01-01T00:00:00.000Z"),
      seed: DEMO_DATA,
    });

    expect(result.source).toBe("v12");
    expect(result.data.revenue.totals[0]?.revenue).toBe(777);
  });

  it("ignores an older saved payload", () => {
    const saved = seededRevenue(555, "2025-12-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2025-12-01T00:00:00.000Z"),
      seed: DEMO_DATA,
    });

    expect(result.source).toBe("seed");
    expect(result.data.revenue.totals[0]?.revenue).toBe(DEMO_DATA.revenue.totals[0]?.revenue);
  });

  it("treats unparseable timestamps as zero", () => {
    const saved = seededRevenue(555);
    const raw = JSON.stringify({
      savedAt: "not a date",
      sourceImportedAt: null,
      data: saved,
    });
    const result = restoreAppData({ v12: raw, seed: DEMO_DATA });

    expect(result.source).toBe("seed");
  });

  it("prefers a newer v11 payload over an older v12 payload", () => {
    const saved = seededRevenue(999, "2026-02-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2026-02-01T00:00:00.000Z"),
      v11: legacyEnvelope("2026-04-01T00:00:00.000Z"),
      seed: DEMO_DATA,
    });

    expect(result.source).toBe("v11");
  });

  it("prefers v12 when both saved keys have the same time", () => {
    const saved = seededRevenue(999, "2026-03-01T00:00:00.000Z");
    const result = restoreAppData({
      v12: encodeEnvelope(saved, "2026-03-01T00:00:00.000Z"),
      v11: legacyEnvelope("2026-03-01T00:00:00.000Z"),
      seed: DEMO_DATA,
    });

    expect(result.source).toBe("v12");
  });

  it("falls back to a valid v11 payload when v12 is invalid", () => {
    const result = restoreAppData({
      v12: "not json",
      v11: legacyEnvelope(),
      seed: DEMO_DATA,
    });

    expect(result.source).toBe("v11");
    expect(result.data.revenue.totals).toEqual(DEMO_DATA.revenue.totals);
  });

  it("falls back to the seed when both storage keys are unusable", () => {
    const result = restoreAppData({ v12: "not json", v11: "{}", seed: DEMO_DATA });

    expect(result.source).toBe("seed");
    expect(result.data).toEqual(DEMO_DATA);
  });
});
