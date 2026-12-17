import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ErrorBoundary } from "./error-boundary";
import { PageErrorFallback } from "./page-error-fallback";

describe("ErrorBoundary", () => {
  it("renders children while there is no error", () => {
    const html = renderToStaticMarkup(
      <ErrorBoundary>
        <span>Conteúdo da tela</span>
      </ErrorBoundary>,
    );

    expect(html).toContain("Conteúdo da tela");
    expect(html).not.toContain("Tentar novamente");
  });

  it("enters the error state from a render failure", () => {
    expect(ErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true });
  });

  it("renders the pt-BR fallback with a retry action", () => {
    const html = renderToStaticMarkup(<PageErrorFallback onRetry={() => {}} />);

    expect(html).toContain('role="alert"');
    expect(html).toContain("Não foi possível exibir esta tela");
    expect(html).toContain("Tentar novamente");
    expect(html).toContain("Seus dados importados não foram alterados");
  });
});
