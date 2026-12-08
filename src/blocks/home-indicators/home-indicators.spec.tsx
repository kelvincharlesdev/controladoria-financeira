import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatNumber } from "@/core/format";

import { HomeIndicators } from "./home-indicators";

const items = [
  {
    id: "current-liquidity",
    name: "Liquidez Corrente",
    normalized: 2,
    status: { key: "good" as const, label: "Adequado" },
  },
  {
    id: "immediate-liquidity",
    name: "Liquidez Imediata",
    normalized: 0.5,
    status: { key: "critical" as const, label: "Crítico" },
  },
  {
    id: "solvency",
    name: "Grau de Solvência",
    normalized: 150,
    status: { key: "warning" as const, label: "Atenção" },
  },
];

describe("HomeIndicators", () => {
  it("renders names, formatted values, and statuses", () => {
    const html = renderToStaticMarkup(<HomeIndicators indicators={items} />);

    expect(html).toContain("Indicadores Financeiros");
    expect(html).toContain("Liquidez Corrente");
    expect(html).toContain(`${formatNumber(2)}x`);
    expect(html).toContain(`${formatNumber(0.5)}x`);
    expect(html).toContain(`${formatNumber(150)}%`);
    expect(html).toContain("Adequado");
    expect(html).toContain("Crítico");
    expect(html).toContain("Atenção");
  });

  it("renders the legacy empty state", () => {
    const html = renderToStaticMarkup(<HomeIndicators indicators={[]} />);

    expect(html).toContain("Sem indicadores disponíveis.");
  });

  it("renders the view-all action when provided", () => {
    const html = renderToStaticMarkup(<HomeIndicators indicators={items} onViewAll={() => {}} />);

    expect(html).toContain("Ver todos ↗");
  });
});
