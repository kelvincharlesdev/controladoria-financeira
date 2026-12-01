import { describe, expect, it } from "vitest";

import { MONTHS, isMonthIndex, monthName } from "./months";

describe("months", () => {
  it("keeps the legacy month order", () => {
    expect(MONTHS).toHaveLength(12);
    expect(MONTHS[0]).toBe("Janeiro");
    expect(MONTHS[11]).toBe("Dezembro");
  });

  it("validates month indexes", () => {
    expect(isMonthIndex(0)).toBe(true);
    expect(isMonthIndex(11)).toBe(true);
    expect(isMonthIndex(12)).toBe(false);
    expect(isMonthIndex(-1)).toBe(false);
    expect(isMonthIndex(1.5)).toBe(false);
  });

  it("returns the month name by index", () => {
    expect(monthName(0)).toBe("Janeiro");
    expect(monthName(10)).toBe("Novembro");
  });
});
