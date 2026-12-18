import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";

import { LEGACY_STORAGE_KEY, STORAGE_KEY, decodeEnvelope, encodeEnvelope } from "./envelope";

describe("persistence envelope", () => {
  it("uses the v12 storage key and keeps the legacy key for migration", () => {
    expect(STORAGE_KEY).toBe("controladoria-financeira-2026-v12");
    expect(LEGACY_STORAGE_KEY).toBe("controladoria-financeira-2026-v11");
  });

  it("writes savedAt, sourceImportedAt, and data", () => {
    const raw = encodeEnvelope(DEMO_DATA, "2026-02-01T00:00:00.000Z");
    const payload = JSON.parse(raw) as Record<string, unknown>;

    expect(payload.savedAt).toBe("2026-02-01T00:00:00.000Z");
    expect(payload.sourceImportedAt).toBe(DEMO_DATA.dataQuality.importedAt);
    expect(payload.data).toBeTruthy();
  });

  it("round-trips a valid payload", () => {
    const raw = encodeEnvelope(DEMO_DATA, "2026-02-01T00:00:00.000Z");
    const decoded = decodeEnvelope(raw);

    expect(decoded?.data).toEqual(DEMO_DATA);
    expect(decoded?.savedAt).toBe("2026-02-01T00:00:00.000Z");
  });

  it("returns null for unreadable or invalid payloads", () => {
    expect(decodeEnvelope(null)).toBeNull();
    expect(decodeEnvelope("")).toBeNull();
    expect(decodeEnvelope("not json")).toBeNull();
    expect(decodeEnvelope(JSON.stringify({ savedAt: "2026-02-01" }))).toBeNull();
    expect(decodeEnvelope(JSON.stringify({ data: { revenue: {} } }))).toBeNull();
  });
});
