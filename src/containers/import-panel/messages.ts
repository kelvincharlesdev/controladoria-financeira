export const IMPORT_DIALOG_TITLE = "Importar dados financeiros";

export const IMPORT_DIALOG_DESCRIPTION =
  "Selecione a planilha de fechamento mensal. O sistema identifica as abas de despesas, orçamento, indicadores, inadimplência e faturamento por canal e recalcula o painel automaticamente.";

export const EMPTY_SELECTION_MESSAGE = "Selecione pelo menos uma planilha.";

export const INVALID_EXTENSION_MESSAGE = "Selecione apenas arquivos .xlsx ou .xls.";

export const TOO_MANY_FILES_MESSAGE = "Selecione no máximo 10 planilhas por vez.";

export const FILE_TOO_LARGE_MESSAGE = "Cada planilha deve ter no máximo 50 MB.";

export const READ_ERROR_MESSAGE = "Não foi possível ler as planilhas selecionadas.";

export const UNEXPECTED_ERROR_MESSAGE = "Não foi possível processar as planilhas selecionadas.";

export function buildSuccessMessage(warningCount: number, lastActiveMonth: string): string {
  return warningCount > 0
    ? `Dashboard atualizado até ${lastActiveMonth} com ${warningCount} ponto(s) de atenção na validação cruzada.`
    : `Planilha validada e dashboard atualizado até ${lastActiveMonth}.`;
}
