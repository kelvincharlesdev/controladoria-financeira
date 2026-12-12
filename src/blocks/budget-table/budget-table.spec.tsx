import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrencyDetailed } from "@/core/format";

import { BudgetTable, toggleExpanded, type BudgetTableRow } from "./budget-table";

const rows: BudgetTableRow[] = [
  {
    category: "Despesas Administrativas",
    budget: 1000,
    actual: 1500,
    deviation: 500,
    executionDisplay: "150,0%",
    situation: { key: "critical", label: "Crítico" },
    categories: [
      { category: "Categoria A", total: 900 },
      { category: "Categoria B", total: 600 },
    ],
  },
  {
    category: "Despesas Financeiras / Bancos",
    budget: 0,
    actual: 250,
    deviation: 250,
    executionDisplay: "—",
    situation: { key: "critical", label: "Sem orçamento" },
    categories: [{ category: "Categoria C", total: 250 }],
  },
  {
    category: "Despesas com Pessoal",
    budget: 2000,
    actual: 2080,
    deviation: 80,
    executionDisplay: "104,0%",
    situation: { key: "warning", label: "Atenção" },
    categories: [{ category: "Categoria D", total: 2080 }],
  },
  {
    category: "Investimento",
    budget: 500,
    actual: 450,
    deviation: -50,
    executionDisplay: "90,0%",
    situation: { key: "good", label: "Controlado" },
    categories: [{ category: "Categoria E", total: 450 }],
  },
];

describe("toggleExpanded", () => {
  it("adds and removes a key without mutating the original set", () => {
    const original = new Set<string>();

    const opened = toggleExpanded(original, "budget-group-0");
    expect(opened.has("budget-group-0")).toBe(true);
    expect(original.has("budget-group-0")).toBe(false);

    const closed = toggleExpanded(opened, "budget-group-0");
    expect(closed.has("budget-group-0")).toBe(false);
  });
});

describe("BudgetTable", () => {
  it("renders the group rows, detailed values, and collapsed detail regions", () => {
    const html = renderToStaticMarkup(<BudgetTable rows={rows} />);

    expect(html).toContain("Execução orçamentária por Grupo Omie");
    expect(html).toContain("Despesas Administrativas");
    expect(html).toContain(formatCurrencyDetailed(1000));
    expect(html).toContain(formatCurrencyDetailed(1500));
    expect(html).toContain("Crítico");
    expect(html).toContain("Sem orçamento");
    expect(html).toContain("Atenção");
    expect(html).toContain("Controlado");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="budget-group-0-categories"');
    expect(html.match(/hidden=""/g)).toHaveLength(4);
    expect(html).toContain("Categoria A");
    expect(html).toContain("orçamento no nível do Grupo Omie");
  });

  it("shows the detail rows when a group starts expanded", () => {
    const html = renderToStaticMarkup(
      <BudgetTable rows={rows} initialExpanded={["budget-group-0"]} />,
    );

    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('id="budget-group-0-categories"');
    expect(html).toContain(formatCurrencyDetailed(900));
    expect(html.match(/hidden=""/g)).toHaveLength(3);
  });

  it("renders a single spanning empty row when no groups match", () => {
    const html = renderToStaticMarkup(<BudgetTable rows={[]} />);

    expect(html).toContain("Nenhum grupo encontrado para os filtros aplicados.");
    expect(html).toContain('colSpan="6"');
  });
});
