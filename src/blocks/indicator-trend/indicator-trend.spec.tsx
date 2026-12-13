import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IndicatorTrend } from "./indicator-trend";

const trend = {
  name: "Liquidez Corrente",
  dates: ["2026-01-10T12:00:00Z", "2026-02-10T12:00:00Z"],
  values: [2.5, 2.8],
  min: 2.5,
  max: 3.2,
};

describe("IndicatorTrend", () => {
  it("renders the panel and chart with the selected indicator", () => {
    const html = renderToStaticMarkup(<IndicatorTrend trend={trend} />);

    expect(html).toContain("Evolução semanal");
    expect(html).toContain(
      "Medições reais da planilha e faixa gerencial do indicador selecionado.",
    );
    expect(html).toContain('aria-label="Evolução semanal');
  });

  it("renders the empty state without measurements", () => {
    const html = renderToStaticMarkup(
      <IndicatorTrend trend={{ ...trend, dates: [], values: [] }} />,
    );

    expect(html).toContain("Sem medições para o indicador selecionado.");
    expect(html).not.toContain("<canvas");
  });

  it("renders the empty state without a selected indicator", () => {
    const html = renderToStaticMarkup(<IndicatorTrend trend={null} />);

    expect(html).toContain("Sem medições para o indicador selecionado.");
  });
});
