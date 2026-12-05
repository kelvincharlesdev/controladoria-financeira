import { appDataSchema, type AppData } from "@/types";

export const STORAGE_KEY = "controladoria-financeira-2026-v12";
export const LEGACY_STORAGE_KEY = "controladoria-financeira-2026-v11";
export const MAX_ENVELOPE_LENGTH = 10_000_000;

export interface PersistenceEnvelope {
  savedAt: string;
  sourceImportedAt: string | null;
  data: AppData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function encodeEnvelope(data: AppData, savedAt: string): string {
  return JSON.stringify({
    savedAt,
    sourceImportedAt: data.dataQuality.importedAt ?? null,
    data,
  });
}

export function decodeEnvelope(raw: string | null | undefined): PersistenceEnvelope | null {
  if (!raw || raw.length > MAX_ENVELOPE_LENGTH) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) return null;

  const data = appDataSchema.safeParse(parsed.data);
  if (!data.success) return null;

  return {
    savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : "",
    sourceImportedAt: typeof parsed.sourceImportedAt === "string" ? parsed.sourceImportedAt : null,
    data: data.data,
  };
}
