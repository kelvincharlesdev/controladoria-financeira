import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DebtInstitutionExposure } from "./debt-institution-exposure";

describe("DebtInstitutionExposure", () => {
  it("renders the institution exposure rows", () => {
    const html = renderToStaticMarkup(
      <DebtInstitutionExposure
        rows={[
          { name: "Caixa", total: "R$ 1.350", lastMonth: "jan. de 27" },
          { name: "Sem parcela", total: "R$ 0", lastMonth: "-" },
        ]}
      />,
    );

    expect(html).toContain("Exposição por instituição");
    expect(html).toContain("Último vencimento");
    expect(html).toContain("Caixa");
    expect(html).toContain("jan. de 27");
    expect(html).toContain("Sem parcela");
  });
});
