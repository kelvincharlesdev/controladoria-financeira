import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";

import { applyEndChange, applyStartChange, defaultEndIndex, effectiveEndIndex } from "./period";

describe("defaultEndIndex", () => {
  it("uses the last active month", () => {
    expect(defaultEndIndex(MONTHS.slice(0, 6))).toBe(5);
  });

  it("keeps Janeiro when only Janeiro is active", () => {
    expect(defaultEndIndex(MONTHS.slice(0, 1))).toBe(0);
  });

  it("falls back to Setembro for an empty active-month list", () => {
    expect(defaultEndIndex([])).toBe(8);
  });
});

describe("effectiveEndIndex", () => {
  it("uses the fixed end when the user selected one", () => {
    expect(effectiveEndIndex(2, 7, MONTHS.slice(0, 6))).toBe(7);
  });

  it("uses the last active month while the end is auto", () => {
    expect(effectiveEndIndex(2, null, MONTHS.slice(0, 6))).toBe(5);
  });

  it("keeps start before end when the active-month list shrinks", () => {
    expect(effectiveEndIndex(6, null, MONTHS.slice(0, 3))).toBe(6);
  });
});

describe("applyStartChange", () => {
  it("pushes the end when the start passes it", () => {
    expect(applyStartChange(0, 5, 7)).toEqual({ start: 7, end: 7 });
  });

  it("keeps the end when the start stays before it", () => {
    expect(applyStartChange(0, 5, 3)).toEqual({ start: 3, end: 5 });
  });
});

describe("applyEndChange", () => {
  it("pulls the start when the end moves before it", () => {
    expect(applyEndChange(4, 8, 2)).toEqual({ start: 2, end: 2 });
  });

  it("keeps the start when the end stays after it", () => {
    expect(applyEndChange(0, 5, 8)).toEqual({ start: 0, end: 8 });
  });
});
