import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrency, formatPercent } from "@/core/format";

import {
  DelinquencyRecurringDialog,
  buildRecurringSummaryStats,
  recurringInterpretation,
  recurringTrendSentence,
  type DelinquencyRecurringRowView,
} from "./delinquency-recurring-dialog";

const summary = {
  count: 2,
  returned: 300,
  participation: 0.6,
  averageRate: 0.12,
};

const rows: DelinquencyRecurringRowView[] = [
  {
    creditor: {
      name: "Credor Crítico",
      deposited: 2000,
      returned: 300,
      rate: 0.15,
      monthsWithReturns: 3,
    },
    monthly: [
      { month: "Janeiro", deposited: 700, returned: 0, rate: 0 },
      { month: "Fevereiro", deposited: 650, returned: 100, rate: 100 / 650 },
      { month: "Março", deposited: 650, returned: 200, rate: 200 / 650 },
    ],
    share: 0.6,
    trend: 1,
    interpretation: "critical",
  },
  {
    creditor: {
      name: "Credor Moderado",
      deposited: 1000,
      returned: 40,
      rate: 0.04,
      monthsWithReturns: 3,
    },
    monthly: [
      { month: "Janeiro", deposited: 400, returned: 10, rate: 0.025 },
      { month: "Fevereiro", deposited: 300, returned: 20, rate: 0.0667 },
      { month: "Março", deposited: 300, returned: 10, rate: 0.0333 },
    ],
    share: 0.08,
    trend: 0,
    interpretation: "warning",
  },
];

describe("buildRecurringSummaryStats", () => {
  it("formats the legacy summary block", () => {
    expect(buildRecurringSummaryStats(summary)).toEqual([
      { label: "Reincidentes", value: "2" },
      { label: "Valor devolvido", value: formatCurrency(300) },
      { label: "Participação", value: formatPercent(0.6) },
      { label: "Taxa média", value: formatPercent(0.12) },
    ]);
  });
});

describe("recurring helper text", () => {
  it("preserves the legacy interpretation and trend sentences", () => {
    expect(recurringInterpretation("critical")).toBe(
      "Risco crítico: a taxa ponderada supera 5%. Recomenda-se revisão de limite, cobrança e condições de venda.",
    );
    expect(recurringInterpretation("warning")).toBe(
      "Risco de atenção: a recorrência exige acompanhamento próximo e avaliação do comportamento de pagamento.",
    );
    expect(recurringInterpretation("good")).toBe(
      "Recorrente, porém com taxa consolidada controlada. A reincidência deve continuar sendo monitorada.",
    );
    expect(recurringTrendSentence(1)).toBe(
      "O valor devolvido aumentou 100,0% entre a primeira e a última ocorrência.",
    );
    expect(recurringTrendSentence(-0.5)).toBe(
      "O valor devolvido caiu 50,0% entre a primeira e a última ocorrência.",
    );
    expect(recurringTrendSentence(0.05)).toBe(
      "O valor devolvido permaneceu relativamente estável entre as ocorrências.",
    );
  });
});

describe("DelinquencyRecurringDialog", () => {
  it("renders the legacy dialog summary and row actions", () => {
    const html = renderToStaticMarkup(
      <DelinquencyRecurringDialog
        open
        firstMonth="Janeiro"
        lastMonth="Junho"
        summary={summary}
        rows={rows}
        selectedName={null}
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("Credores reincidentes");
    expect(html).toContain(
      "Período: Janeiro a Junho. Reincidente = devolução registrada em três ou mais meses do período.",
    );
    expect(html).toContain("Reincidentes");
    expect(html).toContain(formatCurrency(300));
    expect(html).toContain("Credor Crítico");
    expect(html).toContain("Credor Moderado");
    expect(html).toContain("Analisar");
    expect(html).toContain(
      "Selecione um credor para visualizar a evolução mensal e a leitura gerencial.",
    );
  });

  it("renders the selected credential detail", () => {
    const html = renderToStaticMarkup(
      <DelinquencyRecurringDialog
        open
        firstMonth="Janeiro"
        lastMonth="Junho"
        summary={summary}
        rows={rows}
        selectedName="Credor Crítico"
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(html).toContain("Análise individual no período selecionado.");
    expect(html).toContain(formatCurrency(2000));
    expect(html).toContain(formatCurrency(300));
    expect(html).toContain(formatPercent(0.15));
    expect(html).toContain(formatPercent(0.6));
    expect(html).toContain("Meses com devolução (2)");
    expect(html).toContain("Fevereiro · ");
    expect(html).toContain("Março · ");
    expect(html).toContain(
      "Risco crítico: a taxa ponderada supera 5%. Recomenda-se revisão de limite, cobrança e condições de venda.",
    );
    expect(html).toContain("O valor devolvido aumentou 100,0% entre a primeira e a última ocorrência.");
  });

  it("renders nothing when closed", () => {
    const html = renderToStaticMarkup(
      <DelinquencyRecurringDialog
        open={false}
        firstMonth="Janeiro"
        lastMonth="Junho"
        summary={summary}
        rows={rows}
        selectedName={null}
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(html).toBe("");
  });
});
