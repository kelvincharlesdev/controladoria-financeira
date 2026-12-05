import { describe, expect, it } from "vitest";

import { appDataSchema } from "@/types";

import { DEMO_DATA } from "./demo-data";

describe("DEMO_DATA", () => {
  it("parses as AppData", () => {
    const parsed = appDataSchema.safeParse(DEMO_DATA);

    expect(parsed.success).toBe(true);
  });

  it("uses twelve slots for month-indexed arrays", () => {
    for (const group of DEMO_DATA.expenseGroups) {
      expect(group.actual).toHaveLength(12);
    }

    for (const group of DEMO_DATA.budgetGroups) {
      expect(group.actual).toHaveLength(12);
      expect(group.budget).toHaveLength(12);
    }

    for (const indicator of DEMO_DATA.indicators) {
      expect(indicator.values).toHaveLength(12);
    }
  });

  it("uses synthetic names only", () => {
    const creditorNames = DEMO_DATA.delinquency.flatMap((month) =>
      month.creditors.map((creditor) => creditor.name),
    );
    const channelNames = DEMO_DATA.revenue.channels.map((channel) => channel.channel);

    expect(creditorNames.every((name) => name.includes("Sintétic"))).toBe(true);
    expect(channelNames.every((name) => name.includes("Sintétic"))).toBe(true);
    expect(DEMO_DATA.dataQuality.source).toEqual(["base-sintetica.xlsx"]);
  });

  it("exposes a stable import timestamp for newer-wins", () => {
    expect(Number.isNaN(Date.parse(DEMO_DATA.dataQuality.importedAt))).toBe(false);
  });
});
