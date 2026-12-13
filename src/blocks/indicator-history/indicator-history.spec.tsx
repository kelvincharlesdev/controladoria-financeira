import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IndicatorHistory } from "./indicator-history";

const columns = [
  { id: "current", label: "Liquidez Corrente" },
  { id: "solvency", label: "Grau de Solvência" },
];

const weekly = {
  rows: [{ label: "13/11/26", values: ["3,83", "196,89%"] }],
  emptyLabel: "Sem histórico semanal disponível.",
};

const monthly = {
  rows: [{ label: "nov./2026", values: ["3,83", "196,89%"] }],
  emptyLabel: "Sem fechamentos mensais disponíveis.",
};

function render(mode: "weekly" | "monthly") {
  return renderToStaticMarkup(
    <IndicatorHistory
      mode={mode}
      columns={columns}
      weekly={weekly}
      monthly={monthly}
      onModeChange={() => {}}
    />,
  );
}

describe("IndicatorHistory", () => {
  it("renders the monthly table by default", () => {
    const html = render("monthly");

    expect(html).toContain("Histórico dos indicadores");
    expect(html).toContain("Semanal");
    expect(html).toContain("Mensal");
    expect(html).toContain("nov./2026");
    expect(html).toContain("Liquidez Corrente");
    expect(html).toContain("Grau de Solvência");
    expect(html).toContain("196,89%");
    expect(html).toContain('aria-pressed="true"');
  });

  it("renders the weekly table when selected", () => {
    const html = render("weekly");

    expect(html).toContain("Semana");
    expect(html).toContain("13/11/26");
    expect(html).not.toContain("nov./2026");
  });

  it("renders the legacy empty labels", () => {
    const empty = { rows: [], emptyLabel: "Sem histórico semanal disponível." };
    const html = renderToStaticMarkup(
      <IndicatorHistory
        mode="weekly"
        columns={columns}
        weekly={empty}
        monthly={{ rows: [], emptyLabel: "Sem fechamentos mensais disponíveis." }}
        onModeChange={() => {}}
      />,
    );

    expect(html).toContain("Sem histórico semanal disponível.");
  });
});
