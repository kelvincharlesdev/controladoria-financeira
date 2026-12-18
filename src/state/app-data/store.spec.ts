import { describe, expect, it } from "vitest";

import { EMPTY_APP_DATA } from "@/core/empty-data";
import { STORAGE_KEY, encodeEnvelope } from "@/core/persistence";
import { DEMO_DATA } from "../../../tests/fixtures/synthetic-data";
import type { AppData } from "@/types";

import {
  appDataReducer,
  createInitialState,
  deriveActiveMonths,
  hydrateFromStorage,
  persistAppData,
} from "./store";
import { readStorage, writeStorage, type StorageLike } from "./storage";

function fakeStorage(initial: Record<string, string> = {}): StorageLike & {
  values: Map<string, string>;
} {
  const values = new Map(Object.entries(initial));

  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

function dataWithMarchMovement(): AppData {
  const data = structuredClone(DEMO_DATA);
  for (const group of data.expenseGroups) {
    group.actual = Array(12).fill(0);
  }
  data.expenseGroups[0].actual[2] = 10;
  for (const total of data.revenue.totals) {
    total.revenue = 0;
  }

  return data;
}

describe("app data store", () => {
  it("starts empty without hydration", () => {
    const state = createInitialState();

    expect(state.data).toBe(EMPTY_APP_DATA);
    expect(state.hydrated).toBe(false);
    expect(state.activeMonths).toEqual(["Janeiro"]);
  });

  it("hydrates from a valid saved payload", () => {
    const saved = dataWithMarchMovement();
    saved.dataQuality.importedAt = "2026-05-01T00:00:00.000Z";
    const state = hydrateFromStorage({
      v12: encodeEnvelope(saved, "2026-05-01T00:00:00.000Z"),
    });

    expect(state.hydrated).toBe(true);
    expect(state.data).toEqual(saved);
    expect(state.activeMonths).toEqual(["Janeiro", "Fevereiro", "Março"]);
  });

  it("hydrates empty when no saved payload exists", () => {
    const state = hydrateFromStorage({});

    expect(state.hydrated).toBe(true);
    expect(state.data).toBe(EMPTY_APP_DATA);
    expect(state.activeMonths).toEqual(deriveActiveMonths(EMPTY_APP_DATA));
  });

  it("replaces data and derives active months", () => {
    const state = appDataReducer(createInitialState(), {
      type: "replaceData",
      data: dataWithMarchMovement(),
    });

    expect(state.activeMonths).toEqual(["Janeiro", "Fevereiro", "Março"]);
  });

  it("does not persist before hydration", () => {
    const storage = fakeStorage();
    const written = persistAppData(createInitialState(), storage, "2026-02-01T00:00:00.000Z");

    expect(written).toBe(false);
    expect(storage.values.size).toBe(0);
  });

  it("does not persist the empty placeholder", () => {
    const storage = fakeStorage();
    const state = hydrateFromStorage({});
    const written = persistAppData(state, storage, "2026-02-01T00:00:00.000Z");

    expect(state.data).toBe(EMPTY_APP_DATA);
    expect(written).toBe(true);
    expect(storage.values.size).toBe(0);
  });

  it("persists hydrated non-empty data under the v12 key", () => {
    const storage = fakeStorage();
    const saved = dataWithMarchMovement();
    const state = hydrateFromStorage({
      v12: encodeEnvelope(saved, "2026-02-01T00:00:00.000Z"),
    });
    const written = persistAppData(state, storage, "2026-02-01T00:00:00.000Z");

    expect(written).toBe(true);
    expect(storage.values.has(STORAGE_KEY)).toBe(true);
  });

  it("contains storage failures", () => {
    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const saved = dataWithMarchMovement();
    const hydrated = hydrateFromStorage({
      v12: encodeEnvelope(saved, "2026-02-01T00:00:00.000Z"),
    });

    expect(readStorage(throwingStorage, STORAGE_KEY)).toBeNull();
    expect(writeStorage(throwingStorage, STORAGE_KEY, "{}")).toBe(false);
    expect(persistAppData(hydrated, throwingStorage, "2026-02-01T00:00:00.000Z")).toBe(false);
  });
});
