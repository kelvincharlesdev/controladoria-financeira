export const MAX_IMPORT_FILES = 10;
export const MAX_IMPORT_FILE_BYTES = 50 * 1024 * 1024;

export type FileSelectionIssue = "invalid-extension" | "too-many" | "too-large";

export function hasSpreadsheetExtension(name: string): boolean {
  return /\.(xlsx|xls)$/i.test(name.trim());
}

export function fileSelectionIssue(
  files: readonly { name: string; size: number }[],
): FileSelectionIssue | null {
  if (files.some((file) => !hasSpreadsheetExtension(file.name))) return "invalid-extension";
  if (files.length > MAX_IMPORT_FILES) return "too-many";
  if (files.some((file) => file.size > MAX_IMPORT_FILE_BYTES)) return "too-large";
  return null;
}
