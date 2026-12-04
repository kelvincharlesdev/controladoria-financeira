import { normalizeText } from "@/core/format";

export function sheetKey(value: unknown): string {
  return normalizeText(value)
    .replace(/[%*()/._-]+/g, " ")
    .replace(/\b(de|da|do|das|dos)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function findSheet(
  sheetNames: readonly string[],
  expected: string,
): string | null {
  const target = sheetKey(expected);

  const exact = sheetNames.find((name) => sheetKey(name) === target);
  if (exact) return exact;

  return (
    sheetNames.find((name) => {
      const key = sheetKey(name);
      return key.includes(target) || target.includes(key);
    }) ?? null
  );
}
