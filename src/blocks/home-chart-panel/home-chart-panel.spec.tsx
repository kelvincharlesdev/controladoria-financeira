import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { budgetActualChart, delinquencyChart, revenueExpenseChart } from "./chart-models";
import { HomeChartPanel } from "./home-chart-panel";

describe("chart models", () => {
  it("builds the revenue versus expense bars with legacy colors", () => {
    const chart = revenueExpenseChart(["Jan", "Fev"], [100, 200], [80, 90]);

    expect(chart.labels).toEqual(["Jan", "Fev"]);
    expect(chart.series.map((item) => item.label)).toEqual(["Faturamento", "Despesas"]);
    expect(chart.series.map((item) => item.color)).toEqual(["#0f4c5c", "#8ecae6"]);
    expect(chart.series.every((item) => item.kind === "bar")).toBe(true);
    expect(chart.axes?.[0]).toEqual({ id: "value", format: "compact", position: "left" });
  });

  it("builds the budget versus actual bars", () => {
    const chart = budgetActualChart(["Jan"], [120], [100]);

    expect(chart.series.map((item) => item.label)).toEqual(["Orçado", "Realizado"]);
    expect(chart.series[0]?.data).toEqual([120]);
    expect(chart.series[1]?.data).toEqual([100]);
  });

  it("builds the delinquency line and bars with a percentage axis", () => {
    const chart = delinquencyChart(["Jan", "Fev", "Mar"], [10, 20, null], [0.01, 0.025, null]);

    expect(chart.series[0]).toMatchObject({
      label: "Taxa de devolução",
      kind: "line",
      color: "#245b8f",
      axis: "rate",
    });
    expect(chart.series[0]?.data).toEqual([1, 2.5, null]);
    expect(chart.series[1]).toMatchObject({
      label: "Valor devolvido",
      kind: "bar",
      color: "#0f4c5c",
      axis: "value",
    });
    expect(chart.axes).toEqual([
      { id: "value", format: "compact", position: "left" },
      { id: "rate", format: "percent", position: "right" },
    ]);
  });
});

describe("HomeChartPanel", () => {
  it("renders the panel heading, subtitle, action, and labeled canvas", () => {
    const html = renderToStaticMarkup(
      <HomeChartPanel
        title="Faturamento x Despesas"
        subtitle="Evolução mensal (R$)"
        actionLabel="Abrir análise ↗"
        actionAriaLabel="Abrir análise de Faturamento x Despesas"
        onAction={() => {}}
        chart={revenueExpenseChart(["Jan"], [100], [80])}
      />,
    );

    expect(html).toContain("Faturamento x Despesas");
    expect(html).toContain("Evolução mensal (R$)");
    expect(html).toContain("Abrir análise ↗");
    expect(html).toContain('aria-label="Abrir análise de Faturamento x Despesas"');
    expect(html).toContain('aria-label="Faturamento x Despesas — evolução mensal em reais"');
  });

  it("omits the action button without a handler", () => {
    const html = renderToStaticMarkup(
      <HomeChartPanel
        title="Orçamento x Realizado"
        subtitle="Evolução mensal (R$)"
        chart={budgetActualChart(["Jan"], [120], [100])}
      />,
    );

    expect(html).not.toContain("Abrir análise ↗");
  });
});
