import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { importWorkbooks } from "@/core/import";
import type { ImportOptions } from "@/types";

import { expectDeepClose, loadPrivateGolden } from "./helpers/golden";

interface PrivateImportGolden {
  input: string;
  options: ImportOptions;
  expected: unknown;
}

const goldenPath = path.join(process.cwd(), "tests", "golden", "private", "import-private.json");

describe("private import parity", () => {
  it.skipIf(!fs.existsSync(goldenPath))("matches the private capture when present", () => {
    const golden = loadPrivateGolden<PrivateImportGolden>("import-private.json");
    const workbookPath = path.join(process.cwd(), "tests", "fixtures", "private", golden.input);

    if (!fs.existsSync(workbookPath)) return;

    const aliasesPath = path.join(
      process.cwd(),
      "tests",
      "fixtures",
      "private",
      "creditor-aliases.json",
    );
    const options = fs.existsSync(aliasesPath)
      ? {
          ...golden.options,
          creditorAliases: JSON.parse(fs.readFileSync(aliasesPath, "utf8")) as Record<
            string,
            string
          >,
        }
      : golden.options;

    const result = importWorkbooks(
      [
        {
          name: golden.input,
          data: new Uint8Array(fs.readFileSync(workbookPath)),
        },
      ],
      options,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expectDeepClose(result.data, golden.expected);
  });
});
