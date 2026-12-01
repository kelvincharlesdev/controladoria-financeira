import { describe, expect, it } from "vitest";

import { MONTHS } from "@/types";

import { selectMonthRange } from "./month-selection";

describe("selectMonthRange", () => {
  it("normalizes reversed indices", () => {
    const range = selectMonthRange(MONTHS, 5, 2);

    expect(range.start).toBe(2);
    expect(range.end).toBe(5);
    expect(range.months).toEqual(["Março", "Abril", "Maio", "Junho"]);
  });

  it("limits the range to the supplied active months", () => {
    const active = MONTHS.slice(0, 4);
    const range = selectMonthRange(active, 0, 9);

    expect(range.start).toBe(0);
    expect(range.end).toBe(9);
    expect(range.months).toEqual(["Janeiro", "Fevereiro", "Março", "Abril"]);
  });
});
