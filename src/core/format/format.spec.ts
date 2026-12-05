import { describe, expect, it } from "vitest";

import {
  average,
  compactCurrency,
  escapeHtml,
  formatCurrency,
  formatCurrencyDetailed,
  formatDateTime,
  formatNumber,
  formatPercent,
  normalizeText,
  safeDivide,
  sum,
  toNumber,
} from "./index";

const NBSP = "\u00a0";

describe("currency formatters", () => {
  it("formats whole reais with zero fraction digits", () => {
    expect(formatCurrency(0)).toBe(`R$${NBSP}0`);
    expect(formatCurrency(1234.56)).toBe(`R$${NBSP}1.235`);
    expect(formatCurrency(-98765.4)).toBe(`-R$${NBSP}98.765`);
    expect(formatCurrency(null)).toBe(`R$${NBSP}0`);
  });

  it("formats detailed reais with two fraction digits", () => {
    expect(formatCurrencyDetailed(0)).toBe(`R$${NBSP}0,00`);
    expect(formatCurrencyDetailed(1234.5)).toBe(`R$${NBSP}1.234,50`);
  });

  it("formats percentages with one fraction digit", () => {
    expect(formatPercent(0)).toBe("0,0%");
    expect(formatPercent(0.1234)).toBe("12,3%");
    expect(formatPercent(undefined)).toBe("0,0%");
  });

  it("formats numbers with two fraction digits", () => {
    expect(formatNumber(1234.5)).toBe("1.234,50");
    expect(formatNumber(-1234.5)).toBe("-1.234,50");
  });

  it("formats compact currency", () => {
    expect(compactCurrency(1_234_567)).toBe(`R$${NBSP}1,2${NBSP}mi`);
    expect(compactCurrency(1_234_567_890)).toBe(`R$${NBSP}1,2${NBSP}bi`);
  });

  it("formats timestamps in legacy short date and time", () => {
    expect(formatDateTime("2026-01-01T15:00:00.000Z")).toBe("01/01/2026, 12:00");
    expect(formatDateTime(null)).toBeNull();
    expect(formatDateTime("not a date")).toBeNull();
  });
});

describe("text helpers", () => {
  it("normalizes accents, whitespace, and case", () => {
    expect(normalizeText("  São Paulo. ")).toBe("sao paulo.");
    expect(normalizeText("MARÇO")).toBe("marco");
    expect(normalizeText(null)).toBe("");
  });

  it("parses Brazilian numeric strings", () => {
    expect(toNumber("R$ 1.234,56")).toBe(1234.56);
    expect(toNumber("1.234")).toBe(1234);
    expect(toNumber("12.34")).toBe(12.34);
    expect(toNumber("")).toBe(0);
    expect(toNumber("not a number")).toBe(0);
    expect(toNumber(42)).toBe(42);
  });

  it("escapes HTML-sensitive characters", () => {
    expect(escapeHtml("<a href=\"x\">'&'</a>")).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#039;&amp;&#039;&lt;/a&gt;",
    );
  });
});

describe("numeric helpers", () => {
  it("sums values using the legacy zero fallback", () => {
    expect(sum([1, "2", null, undefined, Number.NaN])).toBe(3);
    expect(sum([])).toBe(0);
  });

  it("averages values", () => {
    expect(average([])).toBe(0);
    expect(average([1, 2, 3])).toBe(2);
  });

  it("divides safely", () => {
    expect(safeDivide(3, 2)).toBe(1.5);
    expect(safeDivide(3, 0)).toBe(0);
  });
});
