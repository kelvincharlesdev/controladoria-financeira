import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";

import {
  DelinquencyInsights,
  buildDelinquencyInsightContent,
  type DelinquencyInsightItem,
} from "./delinquency-insights";

const items: DelinquencyInsightItem[] = [
  {
    kind: "highest-month",
    level: "warning",
    month: "Fevereiro",
    rate: 0.025,
    returned: 20,
    totalRate: 30 / 1800,
  },
  {
    kind: "highest-impact",
    level: "warning",
    creditor: "Credor Sintético B",
    rate: 0.025,
    returned: 20,
    totalRate: 30 / 1800,
  },
  {
    kind: "concentration",
    level: "critical",
    creditors: ["Credor C", "Credor D"],
    totalRate: 0.1,
  },
  {
    kind: "consolidated",
    level: "critical",
    totalRate: 0.1,
  },
];

describe("buildDelinquencyInsightContent", () => {
  it("uses the legacy sentences", () => {
    expect(buildDelinquencyInsightContent(items[0])).toEqual({
      title: "Fevereiro concentrou o maior risco",
      text: `A taxa mensal chegou a ${formatPercent(0.025)}, com ${formatCurrency(20)} devolvidos.`,
    });
    expect(buildDelinquencyInsightContent(items[1])).toEqual({
      title: "Credor Sintético B lidera o impacto financeiro",
      text: `${formatCurrency(20)} devolvidos no período, equivalentes a ${formatPercent(0.025)} do seu volume.`,
    });
    expect(buildDelinquencyInsightContent(items[2])).toEqual({
      title: "Concentração em credores críticos",
      text: "Credor C e Credor D apresentam taxa ponderada superior a 5%.",
    });
    expect(buildDelinquencyInsightContent(items[3])).toEqual({
      title: "Risco consolidado acima do desejável",
      text: `A taxa acumulada é de ${formatPercent(0.1)}. A análise deve priorizar valor devolvido e reincidência, não apenas percentual.`,
    });
  });
});

describe("DelinquencyInsights", () => {
  it("renders the legacy panel and insight cards", () => {
    const html = renderToStaticMarkup(<DelinquencyInsights insights={items} />);

    expect(html).toContain("Leitura gerencial");
    expect(html).toContain("Ocorrências que exigem atenção da cobrança.");
    expect(html).toContain("Fevereiro concentrou o maior risco");
    expect(html).toContain("Credor Sintético B lidera o impacto financeiro");
    expect(html).toContain("Concentração em credores críticos");
    expect(html).toContain("Risco consolidado acima do desejável");
  });
});
