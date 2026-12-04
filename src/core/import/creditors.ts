import { normalizeText } from "@/core/format";
import type { DelinquencyCreditor } from "@/types";

export type CreditorAliases = ReadonlyMap<string, string> | Readonly<Record<string, string>>;

export const DEFAULT_CREDITOR_ALIASES: ReadonlyMap<string, string> = new Map([
  ["fornecedor alfa", "Fornecedor Alfa"],
  ["alfa comercio", "Fornecedor Alfa"],
  ["fornecedor beta", "Fornecedor Beta"],
]);

function aliasKey(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizedAliases(aliases: CreditorAliases): Map<string, string> {
  const entries = aliases instanceof Map ? [...aliases.entries()] : Object.entries(aliases);

  return new Map(entries.map(([key, target]) => [aliasKey(key), target]));
}

export function canonicalCreditorName(
  value: unknown,
  aliases: CreditorAliases = DEFAULT_CREDITOR_ALIASES,
): string {
  const raw = String(value || "")
    .replace(/\s+/g, " ")
    .trim();

  return normalizedAliases(aliases).get(aliasKey(raw)) ?? raw;
}

export interface RawCreditorRow {
  name: unknown;
  deposited: unknown;
  returned: unknown;
}

export function consolidateCreditorRows(
  rows: readonly RawCreditorRow[],
  aliases: CreditorAliases = DEFAULT_CREDITOR_ALIASES,
): DelinquencyCreditor[] {
  const consolidated = new Map<string, DelinquencyCreditor>();

  rows.forEach((row) => {
    const name = canonicalCreditorName(row.name, aliases);
    if (!name || normalizeText(name) === "total") return;

    const current = consolidated.get(name) ?? {
      name,
      deposited: 0,
      returned: 0,
    };

    current.deposited += Number(row.deposited || 0);
    current.returned += Number(row.returned || 0);
    consolidated.set(name, current);
  });

  return [...consolidated.values()];
}
