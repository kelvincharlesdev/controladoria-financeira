import { describe, expect, it } from "vitest";

import {
  compactCurrency,
  formatCurrency,
  formatCurrencyDetailed,
  formatNumber,
  formatPercent,
} from "@/core/format";

const normalize = (value: string) => value.replace(/\u00a0|\u202f/g, " ");

describe("formatter parity", () => {
  it("formats currency with zero decimals", () => {
    expect(normalize(formatCurrency(1234.56))).toBe("R$ 1.235");
    expect(normalize(formatCurrency(0))).toBe("R$ 0");
  });

  it("formats detailed currency with two decimals", () => {
    expect(normalize(formatCurrencyDetailed(1234.56))).toBe("R$ 1.234,56");
  });

  it("formats percent with one decimal", () => {
    expect(normalize(formatPercent(0.1234))).toBe("12,3%");
  });

  it("formats numbers with two decimals", () => {
    expect(normalize(formatNumber(1234.567))).toBe("1.234,57");
  });

  it("formats compact currency", () => {
    expect(normalize(compactCurrency(1234567))).toBe("R$ 1,2 mi");
  });
});
