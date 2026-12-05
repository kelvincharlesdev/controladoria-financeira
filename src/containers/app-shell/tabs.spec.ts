import { describe, expect, it } from "vitest";

import { APP_TABS, DEFAULT_APP_TAB, findAppTab, isAppTabKey } from "./tabs";

describe("app shell tabs", () => {
  it("keeps the seven legacy targets in order", () => {
    expect(APP_TABS.map((tab) => tab.label)).toEqual([
      "Início",
      "Inadimplência",
      "Faturamento x Despesas",
      "Orçamento x Realizado",
      "Indicadores",
      "Gestão do Endividamento",
      "Precificação",
    ]);
  });

  it("uses the legacy data-page keys", () => {
    expect(APP_TABS.map((tab) => tab.key)).toEqual([
      "home",
      "cheques",
      "despesas",
      "orcamento",
      "indicadores",
      "endividamento",
      "precificacao",
    ]);
  });

  it("starts on the legacy active target", () => {
    expect(DEFAULT_APP_TAB).toBe("despesas");
  });

  it("recognizes known keys only", () => {
    expect(isAppTabKey("despesas")).toBe(true);
    expect(isAppTabKey("home")).toBe(true);
    expect(isAppTabKey("login")).toBe(false);
    expect(isAppTabKey("")).toBe(false);
  });

  it("finds exactly one tab per key", () => {
    const tab = findAppTab("indicadores");

    expect(tab.key).toBe("indicadores");
    expect(tab.title).toBe("Indicadores");
  });
});
