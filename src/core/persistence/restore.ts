import type { AppData } from "@/types";

import { decodeEnvelope } from "./envelope";
import { migrateV11Payload } from "./migrate-v11";

export type RestoreSource = "v12" | "v11" | "seed";

export interface RestoreResult {
  data: AppData;
  source: RestoreSource;
}

export interface RestoreInput {
  v12?: string | null;
  v11?: string | null;
  seed: AppData;
}

interface Candidate {
  data: AppData;
  time: number;
  source: Exclude<RestoreSource, "seed">;
}

function toTimestamp(value: string | null | undefined): number {
  if (!value) return 0;

  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function restoreAppData({ v12, v11, seed }: RestoreInput): RestoreResult {
  const seedTime = toTimestamp(seed.dataQuality.importedAt);
  const candidates: Candidate[] = [];

  const savedV12 = decodeEnvelope(v12);
  if (savedV12) {
    candidates.push({
      data: savedV12.data,
      time: toTimestamp(savedV12.sourceImportedAt ?? savedV12.savedAt),
      source: "v12",
    });
  }

  const savedV11 = migrateV11Payload(v11);
  if (savedV11) {
    candidates.push({
      data: savedV11.data,
      time: toTimestamp(savedV11.sourceImportedAt ?? savedV11.savedAt),
      source: "v11",
    });
  }

  const usable = candidates.filter((candidate) => candidate.time >= seedTime);
  if (!usable.length) return { data: seed, source: "seed" };

  const newest = usable.reduce((best, candidate) => {
    if (candidate.time > best.time) return candidate;
    if (candidate.time === best.time && candidate.source === "v12" && best.source !== "v12") {
      return candidate;
    }
    return best;
  });

  return { data: newest.data, source: newest.source };
}
