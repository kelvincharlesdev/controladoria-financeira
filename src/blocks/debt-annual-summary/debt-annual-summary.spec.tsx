import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtAnnualSummary } from "./debt-annual-summary";

describe("DebtAnnualSummary", () => {
  it("renders the annual rows", () => {
    const html = renderToStaticMarkup(
      <DebtAnnualSummary
        rows={[
          { year: "2026", total: "R$ 2.850", average: "R$ 1.425", peak: "R$ 1.500" },
          { year: "2027", total: "R$ 1.200", average: "R$ 1.200", peak: "R$ 1.200" },
        ]}
      />,
    );

    expect(html).toContain("Resumo anual");
    expect(html).toContain("Média mensal");
    expect(html).toContain("2026");
    expect(html).toContain("2027");
    expect(html).toContain("R$ 2.850");
  });
});
