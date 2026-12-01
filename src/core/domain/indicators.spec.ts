import { describe, expect, it } from "vitest";

import type { Indicator } from "@/types";

import {
  distanceToTarget,
  indicatorSnapshot,
  managerialTrend,
  monthlyIndicatorPoints,
  normalizeIndicatorHistory,
  pctChange,
  solvencyPercentage,
} from "./indicators";

const values = (items: (number | null)[]) =>
  Array.from({ length: 12 }, (_, i) => items[i] ?? null);

const makeIndicator = (overrides: Partial<Indicator> = {}): Indicator => ({
  id: "current-liquidity",
  name: "Liquidez Corrente",
  min: 2.5,
  max: 3.2,
  formula: "Ativo Circulante ÷ Passivo Circulante",
  values: values([]),
  history: [],
  ...overrides,
});

describe("indicator calculations", () => {
  it("sorts history points by date", () => {
    const indicator = makeIndicator({
      history: [
        { date: "2026-03-10T12:00:00", value: 3 },
        { date: "2026-01-10T12:00:00", value: 1 },
        { date: "2026-02-10T12:00:00", value: 2 },
      ],
    });

    expect(normalizeIndicatorHistory(indicator).map((point) => point.value)).toEqual([1, 2, 3]);
  });

  it("groups monthly points by the last measurement", () => {
    const indicator = makeIndicator({
      history: [
        { date: "2026-01-05T12:00:00", value: 1 },
        { date: "2026-01-25T12:00:00", value: 3 },
        { date: "2026-02-10T12:00:00", value: 5 },
      ],
    });
    const monthly = monthlyIndicatorPoints(indicator);

    expect(monthly).toHaveLength(2);
    expect(monthly[0]).toMatchObject({ key: "2026-01", close: 3, average: 2, weeks: 2 });
    expect(monthly[1]).toMatchObject({ key: "2026-02", close: 5, average: 5, weeks: 1 });
  });

  it("falls back to month-end dates from monthly values", () => {
    const indicator = makeIndicator({ values: values([1, 2, null, 4]) });
    const points = normalizeIndicatorHistory(indicator);

    expect(points.map((point) => point.value)).toEqual([1, 2, 4]);
    expect(points[0].date.getMonth()).toBe(0);
    expect(points[0].date.getDate()).toBe(31);
    expect(points[2].date.getMonth()).toBe(3);
    expect(points[2].date.getDate()).toBe(30);
  });

  it("reports empty indicators as missing", () => {
    const snapshot = indicatorSnapshot(makeIndicator());

    expect(snapshot.latest).toBeNull();
    expect(snapshot.status).toEqual({ key: "warning", label: "Sem dado" });
  });

  it("computes changes, distance, trend, and snapshot", () => {
    expect(pctChange(120, 100)).toBe(0.2);
    expect(pctChange(120, 0)).toBeNull();
    expect(distanceToTarget({ min: 2.5, max: 3.2 }, 2)).toBe(0.5);
    expect(distanceToTarget({ min: 2.5, max: 3.2 }, 3)).toBe(0);
    expect(managerialTrend({ min: 2.5, max: 3.2 }, 2.4, 2)).toEqual({
      label: "Melhora",
      key: "good",
    });

    const snapshot = indicatorSnapshot(
      makeIndicator({
        history: [
          { date: "2026-01-10T12:00:00", value: 2.4 },
          { date: "2026-02-10T12:00:00", value: 2.8 },
        ],
      }),
    );

    expect(snapshot.latest).toBe(2.8);
    expect(snapshot.previous).toBe(2.4);
    expect(snapshot.weeklyVar).toBeCloseTo((2.8 - 2.4) / 2.4, 12);
    expect(snapshot.status).toEqual({ key: "good", label: "Na meta" });
    expect(snapshot.weeklyTrend).toEqual({ key: "good", label: "Melhora" });
  });

  it("normalizes solvency ratios and percentages", () => {
    expect(solvencyPercentage(1.6)).toBe(160);
    expect(solvencyPercentage(160)).toBe(160);
    expect(solvencyPercentage(null)).toBeNull();
    expect(solvencyPercentage(Number.POSITIVE_INFINITY)).toBeNull();
  });
});
