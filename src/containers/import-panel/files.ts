export function hasSpreadsheetExtension(name: string): boolean {
  return /\.(xlsx|xls)$/i.test(name.trim());
}
