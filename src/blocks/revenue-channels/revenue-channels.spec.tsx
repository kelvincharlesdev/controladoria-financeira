import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrencyDetailed, formatPercent } from "@/core/format";

import { RevenueChannels } from "./revenue-channels";

const seedChannel = {
  channel: "Canal Sintético",
  revenue: 75000,
  share: 1,
  target: 61500,
  difference: 13500,
  attainment: 75000 / 61500,
};

describe("RevenueChannels", () => {
  it("renders the six columns with targets", () => {
    const html = renderToStaticMarkup(<RevenueChannels channels={[seedChannel]} hasTargets />);

    expect(html).toContain("Desempenho dos canais");
    expect(html).toContain("Leitura acumulada do período selecionado.");
    expect(html).toContain("Canal Sintético");
    expect(html).toContain(formatCurrencyDetailed(75000));
    expect(html).toContain(formatPercent(1));
    expect(html).toContain(formatCurrencyDetailed(61500));
    expect(html).toContain(formatPercent(75000 / 61500));
    expect(html).toContain(formatCurrencyDetailed(13500));
    expect(html).toContain("Meta");
    expect(html).toContain("Atingimento");
    expect(html).toContain("Diferença");
  });

  it("hides the target columns without targets", () => {
    const html = renderToStaticMarkup(
      <RevenueChannels
        channels={[{ ...seedChannel, target: null, difference: null, attainment: null }]}
        hasTargets={false}
      />,
    );

    expect(html).toContain("Participação");
    expect(html).not.toContain("Atingimento");
    expect(html).not.toContain("Diferença");
    expect(html).not.toContain(">Meta<");
  });

  it("renders the spanning empty row", () => {
    const html = renderToStaticMarkup(<RevenueChannels channels={[]} hasTargets />);

    expect(html).toContain("Faturamento por canal ainda não informado para o período selecionado.");
    expect(html).toContain('colSpan="6"');
  });
});
