import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PricingPeriod } from "./pricing-period";

function render(overrides: Partial<Parameters<typeof PricingPeriod>[0]> = {}): string {
  return renderToStaticMarkup(
    <PricingPeriod
      start={3}
      end={8}
      count={6}
      onStartChange={() => {}}
      onEndChange={() => {}}
      {...overrides}
    />,
  );
}

describe("PricingPeriod", () => {
  it("renders the legacy labels, defaults, and month count", () => {
    const html = render();

    expect(html).toContain("Período de análise");
    expect(html).toContain("Mês inicial");
    expect(html).toContain("Mês final");
    expect(html).toContain("Meses no período");
    expect(html).toContain(">6<");
    expect(html).toContain("Abril");
    expect(html).toContain("Setembro");
  });

  it("offers all twelve months in each select", () => {
    const html = render();

    expect(html.match(/<option/g)).toHaveLength(24);
  });
});
