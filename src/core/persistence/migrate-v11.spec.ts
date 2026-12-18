import { describe, expect, it } from "vitest";

import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";

import { migrateV11Payload } from "./migrate-v11";

function legacyPayload() {
  const { revenue, delinquency, ...rest } = DEMO_DATA;

  return {
    savedAt: "2026-02-01T00:00:00.000Z",
    sourceImportedAt: "2026-02-01T00:00:00.000Z",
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
  };
}

describe("migrateV11Payload", () => {
  it("maps cheques to delinquency and faturamento to revenue", () => {
    const migrated = migrateV11Payload(JSON.stringify(legacyPayload()));

    expect(migrated).not.toBeNull();
    expect(migrated?.data.revenue.totals).toEqual(DEMO_DATA.revenue.totals);
    expect(migrated?.data.delinquency).toHaveLength(DEMO_DATA.delinquency.length);
  });

  it("converts positional creditors into objects", () => {
    const migrated = migrateV11Payload(JSON.stringify(legacyPayload()));
    const creditor = migrated?.data.delinquency[0]?.creditors[0];

    expect(creditor).toEqual({
      name: "Credor Sintético A",
      deposited: 1000,
      returned: 10,
    });
  });

  it("keeps the legacy envelope timestamps", () => {
    const migrated = migrateV11Payload(JSON.stringify(legacyPayload()));

    expect(migrated?.savedAt).toBe("2026-02-01T00:00:00.000Z");
    expect(migrated?.sourceImportedAt).toBe("2026-02-01T00:00:00.000Z");
  });

  it("returns null when the legacy payload cannot be validated", () => {
    expect(migrateV11Payload(null)).toBeNull();
    expect(migrateV11Payload("not json")).toBeNull();
    expect(migrateV11Payload(JSON.stringify({ data: { cheques: [] } }))).toBeNull();
  });
});
