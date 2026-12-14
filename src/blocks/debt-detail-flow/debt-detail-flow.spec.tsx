import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtDetailFlow } from "./debt-detail-flow";

describe("DebtDetailFlow", () => {
  it("renders dynamic institution columns and the monthly totals", () => {
    const html = renderToStaticMarkup(
      <DebtDetailFlow
        institutions={["Santander", "Itaú"]}
        rows={[
          {
            month: "nov. de 26",
            values: ["R$ 100", "R$ 200"],
            total: "R$ 300",
          },
        ]}
      />,
    );

    expect(html).toContain("Fluxo mensal detalhado");
    expect(html).toContain("Santander");
    expect(html).toContain("Itaú");
    expect(html).toContain("nov. de 26");
    expect(html).toContain("R$ 300");
  });
});
