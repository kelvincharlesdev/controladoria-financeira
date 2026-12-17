import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PersistenceWarning } from "./persistence-warning";

describe("PersistenceWarning", () => {
  it("announces a non-blocking storage warning", () => {
    const html = renderToStaticMarkup(<PersistenceWarning onDismiss={() => {}} />);

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Não foi possível salvar as alterações.");
    expect(html).toContain("dados permanecem disponíveis");
  });

  it("offers a labelled dismiss control", () => {
    const html = renderToStaticMarkup(<PersistenceWarning onDismiss={() => {}} />);

    expect(html).toContain('aria-label="Fechar aviso de armazenamento"');
  });

  it("keeps the polite status region mounted while hidden", () => {
    const html = renderToStaticMarkup(
      <PersistenceWarning visible={false} onDismiss={() => {}} />,
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain("Não foi possível salvar as alterações.");
  });
});
