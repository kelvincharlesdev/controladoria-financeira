import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ExpenseTrend } from "./expense-trend";

describe("ExpenseTrend", () => {
  it("renders the legacy panel and labeled chart", () => {
    const html = renderToStaticMarkup(
      <ExpenseTrend
        labels={["Janeiro", "Fevereiro", "Março"]}
        actual={[6500, 6540, 6580]}
        moving={[6500, 6520, 6540]}
      />,
    );

    expect(html).toContain("Evolução das despesas");
    expect(html).toContain("Total mensal e média móvel dos últimos três meses.");
    expect(html).toContain(
      'aria-label="Evolução das despesas — total mensal e média móvel de três meses"',
    );
  });
});
