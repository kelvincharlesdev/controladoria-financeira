import { appDataSchema, type AppData } from "@/types";

import { MAX_ENVELOPE_LENGTH } from "./envelope";

export interface MigratedPayload {
  savedAt: string;
  sourceImportedAt: string | null;
  data: AppData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeRevenueMonth(value: unknown): unknown {
  if (!isRecord(value)) return value;

  return {
    month: value.month,
    revenue: toNumber(value.revenue),
    target: value.target === null || value.target === undefined ? null : toNumber(value.target),
  };
}

function normalizeRevenue(value: unknown): unknown {
  if (!isRecord(value)) return value;

  const channels = Array.isArray(value.channels)
    ? value.channels.map((channel) =>
        isRecord(channel)
          ? {
              channel: channel.channel,
              months: Array.isArray(channel.months)
                ? channel.months.map(normalizeRevenueMonth)
                : channel.months,
            }
          : channel,
      )
    : value.channels;

  const totals = Array.isArray(value.totals)
    ? value.totals.map(normalizeRevenueMonth)
    : value.totals;

  return { ...value, channels, totals };
}

function normalizeCreditor(value: unknown): unknown {
  if (Array.isArray(value)) {
    return {
      name: String(value[0] ?? ""),
      deposited: toNumber(value[1]),
      returned: toNumber(value[2]),
    };
  }

  if (isRecord(value)) {
    return {
      name: String(value.name ?? ""),
      deposited: toNumber(value.deposited),
      returned: toNumber(value.returned),
    };
  }

  return value;
}

function normalizeDelinquency(value: unknown): unknown {
  if (!Array.isArray(value)) return value;

  return value.map((month) => {
    if (!isRecord(month)) return month;

    const creditors = Array.isArray(month.creditors)
      ? month.creditors.map(normalizeCreditor)
      : month.creditors;

    return { month: month.month, creditors };
  });
}

export function migrateV11Payload(raw: string | null | undefined): MigratedPayload | null {
  if (!raw || raw.length > MAX_ENVELOPE_LENGTH) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) return null;

  const envelope = isRecord(parsed.data) ? parsed : null;
  const legacy = envelope ? envelope.data : parsed;
  if (!isRecord(legacy)) return null;

  const candidate = {
    revenue: legacy.revenue ?? legacy.faturamento,
    delinquency: legacy.delinquency ?? legacy.cheques,
    expenseGroups: legacy.expenseGroups,
    budgetGroups: legacy.budgetGroups,
    indicators: legacy.indicators,
    dataQuality: legacy.dataQuality,
    ...(legacy.debtProjection === undefined ? {} : { debtProjection: legacy.debtProjection }),
  };

  const normalized = {
    ...candidate,
    revenue: normalizeRevenue(candidate.revenue),
    delinquency: normalizeDelinquency(candidate.delinquency),
  };

  const data = appDataSchema.safeParse(normalized);
  if (!data.success) return null;

  const savedAt = envelope && typeof envelope.savedAt === "string" ? envelope.savedAt : "";
  const sourceImportedAt =
    envelope && typeof envelope.sourceImportedAt === "string" ? envelope.sourceImportedAt : null;

  return { savedAt, sourceImportedAt, data: data.data };
}
