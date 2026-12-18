import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TestAppProvider } from "../../../tests/helpers/test-app-provider";

import { ImportPanel } from "./import-panel";

describe("ImportPanel", () => {
  it("renders the header trigger by default", () => {
    const html = renderToStaticMarkup(
      <TestAppProvider>
        <ImportPanel />
      </TestAppProvider>,
    );

    expect(html).toContain('data-import-variant="header"');
    expect(html).toContain("Importar planilhas");
  });

  it("renders the primary onboarding variant", () => {
    const html = renderToStaticMarkup(
      <TestAppProvider>
        <ImportPanel variant="primary" />
      </TestAppProvider>,
    );

    expect(html).toContain('data-import-variant="primary"');
    expect(html).toContain("Importar planilhas");
  });

  it("delegates persistent feedback when an import success callback is supplied", () => {
    const localToast = renderToStaticMarkup(
      <TestAppProvider>
        <ImportPanel />
      </TestAppProvider>,
    );
    const delegatedToast = renderToStaticMarkup(
      <TestAppProvider>
        <ImportPanel onImportSuccess={() => undefined} />
      </TestAppProvider>,
    );

    expect(localToast).toContain('role="status"');
    expect(delegatedToast).not.toContain('role="status"');
  });
});
