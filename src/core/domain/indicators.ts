import { average, normalizeText } from "@/core/format";
import { MONTHS } from "@/types";

import type { Indicator } from "@/types";
import { indicatorTargetStatus } from "./health";
import type { HealthStatus } from "./health";

export const INDICATOR_KEYS = ["current", "dry", "immediate", "general", "solvency"] as const;
export type IndicatorKey = (typeof INDICATOR_KEYS)[number];

export const INDICATOR_COLUMNS: readonly { id: IndicatorKey; label: string }[] = [
  { id: "current", label: "Liquidez Corrente" },
  { id: "dry", label: "Liquidez Seca" },
  { id: "immediate", label: "Liquidez Imediata" },
  { id: "general", label: "Liquidez Geral" },
  { id: "solvency", label: "Grau de Solvência" },
];

const INDICATOR_NAME_KEYS: Record<string, IndicatorKey> = {
  "liquidez corrente": "current",
  "liquidez seca": "dry",
  "liquidez imediata": "immediate",
  "liquidez geral": "general",
  "grau de solvencia": "solvency",
};

export function isIndicatorKey(value: string): value is IndicatorKey {
  return (INDICATOR_KEYS as readonly string[]).includes(value);
}

export function canonicalIndicatorKey(
  indicator: Pick<Indicator, "id" | "name">,
): IndicatorKey | null {
  if (isIndicatorKey(indicator.id)) return indicator.id;

  const nameKey = normalizeText(indicator.name).replace(/\s+/g, " ");

  return INDICATOR_NAME_KEYS[nameKey] ?? null;
}

export interface NormalizedIndicatorPoint {
  date: Date;
  value: number;
}

export interface MonthlyIndicatorPoint {
  key: string;
  date: Date;
  label: string;
  close: number;
  average: number;
  weeks: number;
}

export interface IndicatorSnapshot {
  history: NormalizedIndicatorPoint[];
  monthly: MonthlyIndicatorPoint[];
  latest: number | null;
  previous: number | null;
  currentMonth: MonthlyIndicatorPoint | null;
  previousMonth: MonthlyIndicatorPoint | null;
  weeklyVar: number | null;
  monthlyVar: number | null;
  status: HealthStatus;
  weeklyTrend: HealthStatus;
}

export function normalizeIndicatorHistory(indicator: Indicator): NormalizedIndicatorPoint[] {
  if (Array.isArray(indicator.history) && indicator.history.length) {
    return indicator.history
      .filter(
        (point) =>
          point &&
          point.date &&
          point.value !== null &&
          point.value !== undefined &&
          Number.isFinite(Number(point.value)),
      )
      .map((point) => ({ date: new Date(point.date), value: Number(point.value) }))
      .filter((point) => !Number.isNaN(point.date.getTime()))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  return MONTHS.map((_, index) => ({
    date: new Date(2026, index + 1, 0),
    value: indicator.values?.[index],
  }))
    .filter(
      (point) =>
        point.value !== null && point.value !== undefined && Number.isFinite(Number(point.value)),
    )
    .map((point) => ({ date: point.date, value: Number(point.value) }));
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function indicatorMonthLabel(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" })
    .format(date)
    .replace(" de ", "/");
}

export function monthlyIndicatorPoints(indicator: Indicator): MonthlyIndicatorPoint[] {
  const groups = new Map<string, NormalizedIndicatorPoint[]>();

  normalizeIndicatorHistory(indicator).forEach((point) => {
    const key = monthKey(point.date);
    const bucket = groups.get(key) ?? [];
    bucket.push(point);
    groups.set(key, bucket);
  });

  return [...groups.entries()].map(([key, points]) => {
    const last = points.at(-1)!;

    return {
      key,
      date: last.date,
      label: indicatorMonthLabel(last.date),
      close: last.value,
      average: average(points.map((point) => point.value)),
      weeks: points.length,
    };
  });
}

export function pctChange(current: number, previous: number | null | undefined): number | null {
  return previous !== null && previous !== undefined && previous !== 0
    ? (current - previous) / Math.abs(previous)
    : null;
}

export function distanceToTarget(
  indicator: Pick<Indicator, "min" | "max">,
  value: number,
): number {
  if (indicator.min === null || indicator.max === null) return 0;
  if (value < indicator.min) return indicator.min - value;
  if (value > indicator.max) return value - indicator.max;

  return 0;
}

export function managerialTrend(
  indicator: Pick<Indicator, "min" | "max">,
  current: number | null,
  previous: number | null,
): HealthStatus {
  if (current === null || previous === null || indicator.min === null || indicator.max === null) {
    return { label: "Sem meta definida", key: "warning" };
  }

  const currentDistance = distanceToTarget(indicator, current);
  const previousDistance = distanceToTarget(indicator, previous);
  const relative = Math.abs(previous) ? Math.abs(current - previous) / Math.abs(previous) : 0;

  if (currentDistance < previousDistance - 0.0001) {
    return { label: "Melhora", key: "good" };
  }

  if (currentDistance > previousDistance + 0.0001) {
    return {
      label: "Atenção",
      key: currentDistance > Math.max(indicator.min * 0.12, 0.03) ? "critical" : "warning",
    };
  }

  if (currentDistance === 0 && previousDistance === 0) {
    return { label: relative <= 0.03 ? "Estável" : "Na faixa", key: "good" };
  }

  return { label: relative <= 0.03 ? "Estável" : "Sem melhora", key: "warning" };
}

export function solvencyPercentage(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;

  const numeric = Number(value);

  return Math.abs(numeric) <= 10 ? numeric * 100 : numeric;
}

export function indicatorSnapshot(indicator: Indicator): IndicatorSnapshot {
  const history = normalizeIndicatorHistory(indicator);
  const monthly = monthlyIndicatorPoints(indicator);
  const latest = history.length ? history.at(-1)!.value : null;
  const previous = history.length > 1 ? history.at(-2)!.value : null;
  const currentMonth = monthly.length ? monthly.at(-1)! : null;
  const previousMonth = monthly.length > 1 ? monthly.at(-2)! : null;
  const weeklyVar = latest !== null && previous !== null ? pctChange(latest, previous) : null;
  const monthlyVar =
    currentMonth && previousMonth ? pctChange(currentMonth.close, previousMonth.close) : null;
  const status: HealthStatus =
    latest === null
      ? { key: "warning", label: "Sem dado" }
      : indicator.min === null || indicator.max === null
        ? { key: "warning", label: "Meta não definida" }
        : indicatorTargetStatus(indicator, latest);
  const weeklyTrend =
    latest !== null && previous !== null
      ? managerialTrend(indicator, latest, previous)
      : { key: "warning" as const, label: "Sem comparação" };

  return {
    history,
    monthly,
    latest,
    previous,
    currentMonth,
    previousMonth,
    weeklyVar,
    monthlyVar,
    status,
    weeklyTrend,
  };
}
