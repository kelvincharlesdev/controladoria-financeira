import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";

import { DelinquencyKpis, buildDelinquencyKpiCards } from "./delinquency-kpis";

const seedData = {
  deposited: 1800,
  returned: 30,
  rate: 30 / 1800,
  rateLevel: "good" as const,
  recurring: 0,
  monthCount: 2,
};

describe("buildDelinquencyKpiCards", () => {
  it("builds the seed KPIs and notes", () => {
    const cards = buildDelinquencyKpiCards(seedData);

    expect(cards.map((card) => card.label)).toEqual([
      "Total depositado",
      "Total devolvido",
      "Taxa de devolução",
      "Credores reincidentes",
    ]);
    expect(cards[0].value).toBe(formatCurrency(1800));
    expect(cards[0].note).toBe("2 meses analisados");
    expect(cards[1].value).toBe(formatCurrency(30));
    expect(cards[1].note).toBe(`${formatPercent(30 / 1800)} do volume depositado`);
    expect(cards[2].value).toBe(formatPercent(30 / 1800));
    expect(cards[2].note).toBe("Meta ideal: ≤ 3% · dentro da meta");
    expect(cards[3].value).toBe("0");
    expect(cards[3].action).toBe(false);
  });

  it("uses the legacy return-rate notes and recurrence action", () => {
    const warning = buildDelinquencyKpiCards({ ...seedData, rate: 0.04, rateLevel: "warning" });
    const critical = buildDelinquencyKpiCards({
      ...seedData,
      rate: 0.06,
      rateLevel: "critical",
      recurring: 2,
    });

    expect(warning[2].note).toBe("Meta ideal: ≤ 3% · aceitável até 5%");
    expect(critical[2].note).toBe("Acima do limite aceitável de 5%");
    expect(critical[3].action).toBe(true);
    expect(critical[3].tone).toBe("green");
    expect(buildDelinquencyKpiCards({ ...seedData, recurring: 4 })[3].tone).toBe("yellow");
  });
});

describe("DelinquencyKpis", () => {
  it("renders the four legacy KPI cards", () => {
    const html = renderToStaticMarkup(<DelinquencyKpis data={seedData} />);

    expect(html).toContain("Total depositado");
    expect(html).toContain("Total devolvido");
    expect(html).toContain("Taxa de devolução");
    expect(html).toContain("Credores reincidentes");
    expect(html).toContain(formatCurrency(1800));
    expect(html).toContain("2 meses analisados");
  });

  it("makes the recurring card actionable only above zero", () => {
    const empty = renderToStaticMarkup(<DelinquencyKpis data={seedData} />);
    const actionable = renderToStaticMarkup(
      <DelinquencyKpis data={{ ...seedData, recurring: 2 }} onOpenRecurring={() => {}} />,
    );

    expect(empty).not.toContain('aria-label="Credores reincidentes: 0. Abrir análise"');
    expect(actionable).toContain('aria-label="Credores reincidentes: 2. Abrir análise"');
  });
});
