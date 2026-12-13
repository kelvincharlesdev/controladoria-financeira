import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IndicatorKpis } from "./indicator-kpis";

const kpis = [
  {
    id: "current",
    label: "Liquidez Corrente",
    value: "3,83",
    note: "Meta: 2,50 a 3,20\n↑ 6,2% vs semana anterior\n↓ 4,7% vs mês anterior\nFolga de liquidez",
    tone: "green" as const,
  },
  {
    id: "immediate",
    label: "Liquidez Imediata",
    value: "0,00",
    note: "Meta gerencial: não definida\nSem semana anterior\nSem fechamento anterior\nMeta não definida",
    tone: "blue" as const,
  },
];

describe("IndicatorKpis", () => {
  it("renders the legacy panel and indicator cards", () => {
    const html = renderToStaticMarkup(<IndicatorKpis kpis={kpis} />);

    expect(html).toContain("Liquidez e solvência");
    expect(html).toContain("Liquidez Corrente");
    expect(html).toContain("3,83");
    expect(html).toContain("Meta: 2,50 a 3,20");
    expect(html).toContain("Folga de liquidez");
    expect(html).toContain("Meta gerencial: não definida");
  });

  it("renders the legacy empty state", () => {
    const html = renderToStaticMarkup(<IndicatorKpis kpis={[]} />);

    expect(html).toContain("Sem indicadores disponíveis.");
  });
});
