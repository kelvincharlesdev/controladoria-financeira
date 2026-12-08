import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HomePeriod } from "./home-period";

function renderPeriod(start = 0, end = 5): string {
  return renderToStaticMarkup(
    <HomePeriod start={start} end={end} onStartChange={() => {}} onEndChange={() => {}} />,
  );
}

describe("HomePeriod", () => {
  it("renders the legacy period panel with labeled selects", () => {
    const html = renderPeriod();

    expect(html).toContain("Período de análise");
    expect(html).toContain("Selecione os meses que entrarão na visão executiva.");
    expect(html).toContain("Mês inicial");
    expect(html).toContain("Mês final");
    expect((html.match(/<select/g) ?? []).length).toBe(2);
  });

  it("lists the twelve pt-BR months", () => {
    const html = renderPeriod();

    for (const month of [
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro",
    ]) {
      expect(html).toContain(month);
    }
  });

  it("selects the supplied range", () => {
    const html = renderPeriod(2, 7);

    expect(html).toContain('value="2"');
    expect(html).toContain('value="7"');
    expect((html.match(/selected=""/g) ?? []).length).toBe(2);
  });
});
