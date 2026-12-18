import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ImportDialog, type ImportDialogProps } from "./import-dialog";

function renderDialog(overrides: Partial<ImportDialogProps> = {}): string {
  const props: ImportDialogProps = {
    open: true,
    title: "Importar dados financeiros",
    description: "Selecione a planilha de fechamento mensal.",
    files: ["a.xlsx", "b.xls"],
    busy: false,
    errors: [],
    notice: null,
    onFileChange: () => {},
    onCancel: () => {},
    onProcess: () => {},
    ...overrides,
  };

  return renderToStaticMarkup(<ImportDialog {...props} />);
}

describe("ImportDialog", () => {
  it("renders a labelled modal dialog", () => {
    const html = renderDialog();

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("Importar dados financeiros");
    expect(html).toContain('accept=".xlsx,.xls"');
    expect(html).toContain("multiple");
    expect(html).not.toContain('id="import-dialog-title"');
    expect(html).toMatch(/aria-labelledby="([^"]+)"/);
    expect(html).toMatch(/aria-describedby="([^"]+)"/);
  });

  it("lists selected files and both actions", () => {
    const html = renderDialog();

    expect(html).toContain("a.xlsx");
    expect(html).toContain("b.xls");
    expect(html).toContain("Cancelar");
    expect(html).toContain("Processar arquivos");
  });

  it("keeps a polite live region mounted with no feedback", () => {
    const html = renderDialog();

    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-atomic="true"');
  });

  it("renders notices and errors inside the mounted live region", () => {
    const html = renderDialog({
      notice: "Selecione ao menos uma planilha.",
      errors: ["Falha A", "Falha B"],
    });

    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Selecione ao menos uma planilha.");
    expect(html).toContain("Falha A");
    expect(html).toContain("Falha B");
  });

  it("disables the actions while busy", () => {
    const html = renderDialog({ busy: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Processando...");
    expect(html.match(/disabled/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it("renders nothing when closed", () => {
    expect(renderDialog({ open: false })).toBe("");
  });
});
