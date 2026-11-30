import fs from "node:fs";
import path from "node:path";

import * as XLSX from "xlsx";

const DEFAULT_INPUTS = [
  "planilhas/planilha-exemplo-1.xlsx",
  "planilhas/planilha-exemplo-2.xlsx",
];

const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const args = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const inputs = args.length ? args : DEFAULT_INPUTS.filter((file) => fs.existsSync(file));

if (!inputs.length) {
  console.error("No input workbooks found. Pass one or more .xlsx paths.");
  process.exit(1);
}

const outputDir = path.join(process.cwd(), "tests", "fixtures", "private");
fs.mkdirSync(outputDir, { recursive: true });

for (const input of inputs) {
  const workbook = XLSX.read(fs.readFileSync(input), { type: "buffer", cellDates: true });
  const sheetName = workbook.SheetNames.find(
    (name) =>
      normalize(name).includes("gestao") && normalize(name).includes("endividamento"),
  );

  if (!sheetName) {
    throw new Error(`Debt sheet not found in ${input}.`);
  }

  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
    header: 1,
    defval: null,
    raw: true,
  });

  const headerIndex = rows.findIndex((row) =>
    normalize(row?.[1]).includes("santander"),
  );

  if (headerIndex < 0) {
    throw new Error(`Debt header not found in ${input}.`);
  }

  const header = rows[headerIndex];
  const totalColumn = header.findIndex(
    (value, index) => index > 0 && normalize(value).includes("total"),
  );
  const institutionCount = totalColumn - 1;

  if (totalColumn < 2 || institutionCount !== 5) {
    throw new Error(
      `Expected 5 institutions followed by a total column in ${input}; found ${institutionCount}.`,
    );
  }

  rows[headerIndex] = [
    ...header.slice(0, totalColumn),
    "Instituição 6",
    ...header.slice(totalColumn),
  ];

  for (let index = headerIndex + 1; index < rows.length; index += 1) {
    const row = Array.isArray(rows[index]) ? rows[index] : [];
    if (!row.some((value) => value !== null && value !== "")) continue;

    while (row.length < totalColumn + 1) row.push(null);
    row.splice(totalColumn, 0, 0);
    rows[index] = row;
  }

  workbook.Sheets[sheetName] = XLSX.utils.aoa_to_sheet(rows);

  const output = path.join(
    outputDir,
    `${path.basename(input, path.extname(input))}-6h.xlsx`,
  );

  fs.writeFileSync(
    output,
    XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }),
  );

  console.log(
    `${path.relative(process.cwd(), input)} -> ${path.relative(process.cwd(), output)}`,
  );
}
