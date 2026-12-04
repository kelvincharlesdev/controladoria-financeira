import * as XLSX from "xlsx";

export const SYNTHETIC_IMPORT_FILE = "planilha-20260115.xlsx";

export const SYNTHETIC_IMPORT_OPTIONS = {
  now: "2026-02-01T12:00:00.000Z",
  today: "2026-03-15",
} as const;

function budgetHeader(): unknown[] {
  const header = Array(14).fill(null);
  header[0] = "Categoria";
  header[1] = "Janeiro";
  header[2] = "Fevereiro";
  return header;
}

function budgetRow(): unknown[] {
  const row = Array(14).fill(0);
  row[0] = "Aluguel";
  row[1] = 10;
  row[2] = 5;
  row[13] = 120;
  return row;
}

function append(workbook: XLSX.WorkBook, name: string, rows: unknown[][]): void {
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
}

export function buildSyntheticWorkbook(): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();

  append(workbook, "Soma por categoria", [
    ["Grupos", "Categorias", "Janeiro", "Fevereiro"],
    ["Administrativas", "Aluguel", 100, 0],
    ["Administrativas", "Luz", 50, 0],
    ["Administrativas", 12345, 10, 0],
    [null, null, 999, 0],
  ]);

  append(workbook, "Orçamentos", [budgetHeader(), budgetRow(), ["TOTAL", 10, 5]]);

  append(workbook, "Indicadores", [
    ["Indicador", "2026-01-31", "2026-02-28", "2026-03-31"],
    ["Liquidez Corrente", 2.1, 2.2, 2.3],
  ]);

  append(workbook, "% de Inadimpencias", [
    ["Janeiro"],
    ["Credor", "Depositado", "Devolvido"],
    ["Credor A", 100, 10],
    ["Credor B", 50, 0],
    ["Total", 150, 10],
  ]);

  append(workbook, "Faturamento por Canal de Venda", [
    ["Mês", "Atacado", "Marketplace", "Total"],
    ["Janeiro", 100, 50, 200],
    ["Fevereiro", 10, 0, 0],
    ["Mês", "Atacado", "Marketplace", "Total"],
    ["Janeiro", 80, 20, 100],
    ["Fevereiro", 5, 5, 10],
  ]);

  append(workbook, "Gestão de Endividamento", [
    ["Data", "Santander", "Itaú", "Bradesco", "BB", "Caixa", "Total"],
    ["01/2026", 1, 2, 3, 4, 5, 15],
    ["02/2026", 2, 2, 2, 2, 2, 10],
  ]);

  return workbook;
}

export function buildDebtWorkbook(): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  append(workbook, "Gestão de Endividamento", [
    ["Data", "Santander", "Itaú", "Bradesco", "BB", "Caixa", "Total"],
    ["04/2026", 4, 4, 4, 4, 4, 20],
  ]);
  return workbook;
}

export function workbookBytes(workbook: XLSX.WorkBook): ArrayBuffer {
  return XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

export function buildIncompleteWorkbook(): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  append(workbook, "Outra", [["sem dados"]]);
  return workbook;
}

export function buildDebtMismatchWorkbook(): XLSX.WorkBook {
  const workbook = buildSyntheticWorkbook();
  const index = workbook.SheetNames.indexOf("Gestão de Endividamento");
  if (index >= 0) {
    workbook.SheetNames.splice(index, 1);
    delete workbook.Sheets["Gestão de Endividamento"];
  }
  append(workbook, "Gestão de Endividamento", [
    ["Data", "Santander", "Itaú", "Bradesco", "BB", "Caixa", "Total"],
    ["01/2026", 1, 2, 3, 4, 5, 100],
  ]);
  return workbook;
}
