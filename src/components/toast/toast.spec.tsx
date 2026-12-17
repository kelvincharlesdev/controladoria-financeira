import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Toast } from "./toast";

describe("Toast", () => {
  it("keeps the polite status region mounted without a message", () => {
    const html = renderToStaticMarkup(<Toast message={null} onDismiss={() => {}} />);

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain("Fechar aviso");
  });

  it("renders the message and dismiss control inside the status region", () => {
    const html = renderToStaticMarkup(
      <Toast message="Importação concluída." onDismiss={() => {}} />,
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Importação concluída.");
    expect(html).toContain('data-surface="dark"');
    expect(html).toContain('aria-label="Fechar aviso"');
  });
});
