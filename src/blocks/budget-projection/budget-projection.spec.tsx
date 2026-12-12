import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";

import {
  BudgetProjection,
  buildProjectionInsightContent,
  buildProjectionKpis,
  type BudgetProjectionData,
} from "./budget-projection";

const base: BudgetProjectionData = {
  visible: true,
  month: "Novembro",
  cutoffLabel: "17/11/2026",
  elapsedDays: 15,
  daysInMonth: 30,
  remainingDays: 15,
  actual: 400,
  budget: 1000,
  historicalExpenseAverage: null,
  closedMonthCount: 0,
  projectionBasis: "ritmo observado até 17/11/2026",
  elapsedShare: 0.5,
  curveGap: -100,
  remainingBudget: 600,
  projection: {
    projected: 800,
    projectedDeviation: -200,
    projectedExecution: 0.8,
    remainingBudget: 600,
    remainingDays: 15,
    allowedDaily: 40,
    paceAdjustment: null,
  },
  daily: {
    labels: ["01", "02"],
    expected: [500, 1000],
    actual: [400, null],
    projected: [null, 800],
  },
  insight: {
    kind: "within",
    level: "good",
    projected: 800,
    projectedExecution: 0.8,
    allowedDaily: 40,
    reduction: null,
    remainingDays: 15,
  },
  groups: [],
  emptyGroups: true,
};

describe("buildProjectionKpis", () => {
  it("builds the four projection KPIs for a within-budget curve", () => {
    const kpis = buildProjectionKpis(base);

    expect(kpis.map((card) => card.label)).toEqual([
      "Consumo do orçamento",
      "Posição na curva",
      "Projeção de fechamento",
      "Limite diário restante",
    ]);
    expect(kpis[0]).toEqual({
      label: "Consumo do orçamento",
      value: formatPercent(0.4),
      note: `${formatPercent(0.5)} do mês decorrido`,
      tone: "green",
    });
    expect(kpis[1].value).toBe(formatCurrency(100));
    expect(kpis[1].note).toBe("abaixo da curva esperada");
    expect(kpis[2].value).toBe(formatCurrency(800));
    expect(kpis[2].note).toBe(
      "R$\u00a0200 abaixo do orçamento · ritmo observado até 17/11/2026",
    );
    expect(kpis[3].value).toBe(formatCurrency(40));
    expect(kpis[3].note).toBe("15 dias restantes");
  });

  it("flags an over-budget projection in red", () => {
    const kpis = buildProjectionKpis({
      ...base,
      actual: 600,
      curveGap: 100,
      projection: {
        projected: 1200,
        projectedDeviation: 200,
        projectedExecution: 1.2,
        remainingBudget: 400,
        remainingDays: 15,
        allowedDaily: 20,
        paceAdjustment: -0.5,
      },
    });

    expect(kpis[2].tone).toBe("red");
    expect(kpis[2].note).toContain("acima do orçamento");
    expect(kpis[3].tone).toBe("red");
  });
});

describe("buildProjectionInsightContent", () => {
  it("renders the over-budget wording with the pace reduction", () => {
    const content = buildProjectionInsightContent({
      insight: {
        kind: "over-critical",
        level: "critical",
        projected: 1200,
        projectedExecution: 1.2,
        allowedDaily: 20,
        reduction: 0.5,
        remainingDays: 15,
      },
      data: {
        ...base,
        projection: {
          projected: 1200,
          projectedDeviation: 200,
          projectedExecution: 1.2,
          remainingBudget: 400,
          remainingDays: 15,
          allowedDaily: 20,
          paceAdjustment: -0.5,
        },
      },
    });

    expect(content.title).toBe("Risco elevado de estouro");
    expect(content.text).toContain("tende a fechar em R$\u00a01.200");
    expect(content.text).toContain(`${formatCurrency(20)}/dia`);
    expect(content.text).toContain(formatPercent(0.5));
  });

  it("renders the awaiting-history wording", () => {
    const content = buildProjectionInsightContent({
      insight: {
        kind: "awaiting-history",
        level: "warning",
        projected: null,
        projectedExecution: null,
        allowedDaily: null,
        reduction: null,
        remainingDays: 15,
      },
      data: base,
    });

    expect(content.title).toBe("Projeção aguardando base histórica");
    expect(content.text).toContain("Ainda não há despesas realizadas");
  });
});

describe("BudgetProjection", () => {
  it("renders nothing when the panel is not visible", () => {
    expect(
      renderToStaticMarkup(<BudgetProjection data={{ ...base, visible: false }} />),
    ).toBe("");
  });

  it("renders the subtitle, KPIs, curve chart, insight, and empty risks", () => {
    const html = renderToStaticMarkup(<BudgetProjection data={base} />);

    expect(html).toContain("Projeção linear do mês em andamento");
    expect(html).toContain("Novembro/2026 · curva gerencial até 17/11/2026");
    expect(html).toContain("Consumo do orçamento");
    expect(html).toContain("Posição na curva");
    expect(html).toContain("Projeção de fechamento");
    expect(html).toContain("Limite diário restante");
    expect(html).toContain(
      'aria-label="Projeção linear do mês — curva esperada, realizado acumulado e tendência"',
    );
    expect(html).toContain("Curva compatível com o orçamento");
    expect(html).toContain("Como ler a curva");
    expect(html).toContain("Nenhum grupo projeta estouro");
  });

  it("renders curve-group risk cards", () => {
    const html = renderToStaticMarkup(
      <BudgetProjection
        data={{
          ...base,
          groups: [
            {
              name: "Despesas Administrativas",
              actual: 600,
              budget: 500,
              projected: 1200,
              expectedToDate: 250,
              gap: 350,
              projectedGap: 700,
              level: "critical",
            },
          ],
          emptyGroups: false,
        }}
      />,
    );

    expect(html).toContain("1. Despesas Administrativas");
    expect(html).toContain(`Projeção de ${formatCurrency(1200)}`);
    expect(html).toContain(`${formatCurrency(700)} acima do orçamento`);
    expect(html).not.toContain("Nenhum grupo projeta estouro");
  });

  it("omits the chart when there is no projection history", () => {
    const html = renderToStaticMarkup(
      <BudgetProjection
        data={{
          ...base,
          projection: {
            projected: null,
            projectedDeviation: null,
            projectedExecution: null,
            remainingBudget: 600,
            remainingDays: 15,
            allowedDaily: null,
            paceAdjustment: null,
          },
          daily: null,
          insight: {
            kind: "awaiting-history",
            level: "warning",
            projected: null,
            projectedExecution: null,
            allowedDaily: null,
            reduction: null,
            remainingDays: 15,
          },
        }}
      />,
    );

    expect(html).toContain("Projeção aguardando base histórica");
    expect(html).not.toContain("Projeção linear do mês — curva esperada");
  });
});
