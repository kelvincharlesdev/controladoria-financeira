import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ManagerialPressure } from "./managerial-pressure";

describe("ManagerialPressure", () => {
  it("renders the pressure panel and chart", () => {
    const html = renderToStaticMarkup(
      <ManagerialPressure
        chart={{
          labels: ["Jan", "Fev"],
          investment: [2.1, 1.9],
          debt: [3.2, 2.8],
        }}
      />,
    );

    expect(html).toContain("Pressões sobre o faturamento");
    expect(html).toContain("Evolução mensal da pressão dos investimentos");
    expect(html).toContain('aria-label="Pressões sobre o faturamento');
  });

  it("renders the empty state without closed months", () => {
    const html = renderToStaticMarkup(<ManagerialPressure chart={null} />);

    expect(html).toContain("Sem base para análise.");
    expect(html).not.toContain("<canvas");
  });
});
