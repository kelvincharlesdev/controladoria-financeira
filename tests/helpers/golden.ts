import fs from "node:fs";
import path from "node:path";

export const GOLDEN_TOLERANCE = 1e-6;

export function loadGolden<T>(file: string): T {
  const resolved = path.isAbsolute(file) ? file : path.join(process.cwd(), file);

  if (!fs.existsSync(resolved)) {
    throw new Error(`Golden file not found: ${file}. See tests/golden/README.md.`);
  }

  return JSON.parse(fs.readFileSync(resolved, "utf8")) as T;
}

export function loadSyntheticGolden<T>(name: string): T {
  return loadGolden<T>(path.join("tests", "golden", name));
}

export function loadPrivateGolden<T>(name: string): T {
  return loadGolden<T>(path.join("tests", "golden", "private", name));
}

export function expectDeepClose(
  actual: unknown,
  expected: unknown,
  at = "$",
  tolerance = GOLDEN_TOLERANCE,
): void {
  if (typeof actual === "number" && typeof expected === "number") {
    if (!Number.isFinite(actual) || !Number.isFinite(expected)) {
      throw new Error(`${at}: expected finite numbers, got ${actual} and ${expected}.`);
    }

    if (Math.abs(actual - expected) > tolerance) {
      throw new Error(`${at}: expected ${expected}, got ${actual} (tolerance ${tolerance}).`);
    }

    return;
  }

  if (Array.isArray(actual) || Array.isArray(expected)) {
    if (!Array.isArray(actual) || !Array.isArray(expected)) {
      throw new Error(`${at}: expected both values to be arrays.`);
    }

    if (actual.length !== expected.length) {
      throw new Error(`${at}: expected ${expected.length} items, got ${actual.length}.`);
    }

    actual.forEach((value, index) => {
      expectDeepClose(value, expected[index], `${at}[${index}]`, tolerance);
    });

    return;
  }

  if (actual && expected && typeof actual === "object" && typeof expected === "object") {
    const actualRecord = actual as Record<string, unknown>;
    const expectedRecord = expected as Record<string, unknown>;
    const actualKeys = Object.keys(actualRecord).sort();
    const expectedKeys = Object.keys(expectedRecord).sort();

    if (actualKeys.join("|") !== expectedKeys.join("|")) {
      throw new Error(
        `${at}: key mismatch. Expected [${expectedKeys.join(", ")}], got [${actualKeys.join(", ")}].`,
      );
    }

    expectedKeys.forEach((key) => {
      expectDeepClose(actualRecord[key], expectedRecord[key], `${at}.${key}`, tolerance);
    });

    return;
  }

  if (!Object.is(actual, expected)) {
    throw new Error(`${at}: expected ${String(expected)}, got ${String(actual)}.`);
  }
}
