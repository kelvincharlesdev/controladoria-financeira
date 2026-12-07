import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatCurrencyDetailed } from "@/core/format";
import type { PricingCompositionGroup } from "@/types";

import { PricingComposition, toggleExpanded } from "./pricing-composition";

const groups: PricingCompositionGroup[] = [
  {
    key: "price-group-0",
    name: "Despesas com Pessoal",
    total: 150,
    categories: [
      { name: "Adiantamento", total: 50 },
      { name: "Salários", total: 100 },
    ],
  },
  {
    key: "price-group-1",
    name: "Despesas Administrativas",
    total: 70,
    categories: [{ name: "Aluguel", total: 70 }],
  },
];

describe("toggleExpanded", () => {
  it("adds and removes a key without mutating the original set", () => {
    const original = new Set<string>();

    const opened = toggleExpanded(original, "price-group-0");
    expect(opened.has("price-group-0")).toBe(true);
    expect(original.has("price-group-0")).toBe(false);

    const closed = toggleExpanded(opened, "price-group-0");
    expect(closed.has("price-group-0")).toBe(false);
  });
});

describe("PricingComposition", () => {
  it("renders the empty state when no group has movement", () => {
    const html = renderToStaticMarkup(<PricingComposition groups={[]} />);

    expect(html).toContain("Composição dos Rateios");
    expect(html).toContain("Sem despesas elegíveis no período selecionado.");
  });

  it("renders collapsed group rows with totals and hidden category regions", () => {
    const html = renderToStaticMarkup(<PricingComposition groups={groups} />);

    expect(html).toContain("Despesas com Pessoal");
    expect(html).toContain("Despesas Administrativas");
    expect(html).toContain(formatCurrencyDetailed(150));
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="price-group-0-categories"');
    expect(html.match(/hidden=""/g)).toHaveLength(2);
  });

  it("exposes category rows when a group is expanded", () => {
    const html = renderToStaticMarkup(
      <PricingComposition groups={groups} initialExpanded={["price-group-0"]} />,
    );

    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('id="price-group-0-categories"');
    expect(html).toContain("Adiantamento");
    expect(html).toContain("Salários");
    expect(html).toContain(formatCurrencyDetailed(100));
    expect(html.match(/hidden=""/g)).toHaveLength(1);
  });
});
