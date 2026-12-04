import { describe, expect, it } from "vitest";

import { detectMonthColumns, monthIndexFromValue } from "./dates";

describe("monthIndexFromValue", () => {
  it("resolves the legacy serial 46143 to May", () => {
    expect(monthIndexFromValue(46143)).toBe(4);
  });

  it("resolves 2026 dates and text forms", () => {
    expect(monthIndexFromValue(new Date(2026, 2, 15))).toBe(2);
    expect(monthIndexFromValue("2026-03-15")).toBe(2);
    expect(monthIndexFromValue("15/03/2026")).toBe(2);
    expect(monthIndexFromValue("Março")).toBe(2);
    expect(monthIndexFromValue("mar/26")).toBe(2);
  });

  it("rejects out-of-year and unrecognized values", () => {
    expect(monthIndexFromValue(new Date(2025, 2, 15))).toBe(-1);
    expect(monthIndexFromValue("2025-03-15")).toBe(-1);
    expect(monthIndexFromValue("fechamento")).toBe(-1);
    expect(monthIndexFromValue(null)).toBe(-1);
  });

  it("detects month columns with their calendar index", () => {
    expect(detectMonthColumns(["Mês", "Janeiro", "Fevereiro", "Total"])).toEqual([
      { index: 1, monthIndex: 0, month: "Janeiro" },
      { index: 2, monthIndex: 1, month: "Fevereiro" },
    ]);
  });
});
