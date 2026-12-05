export type AppTabKey =
  | "home"
  | "cheques"
  | "despesas"
  | "orcamento"
  | "indicadores"
  | "endividamento"
  | "precificacao";

export interface AppTab {
  key: AppTabKey;
  label: string;
  title: string;
  description: string;
}

export const APP_TABS: readonly AppTab[] = [
  {
    key: "home",
    label: "Início",
    title: "Início",
    description: "Visão executiva consolidada do período de análise.",
  },
  {
    key: "cheques",
    label: "Inadimplência",
    title: "Inadimplência",
    description: "Totais, taxas e credores em aberto por mês.",
  },
  {
    key: "despesas",
    label: "Faturamento x Despesas",
    title: "Faturamento x Despesas",
    description: "Evolução mensal do faturamento e das despesas gerenciais.",
  },
  {
    key: "orcamento",
    label: "Orçamento x Realizado",
    title: "Orçamento x Realizado",
    description: "Execução orçamentária e projeção por grupo.",
  },
  {
    key: "indicadores",
    label: "Indicadores",
    title: "Indicadores",
    description: "Histórico, metas e situação dos indicadores financeiros.",
  },
  {
    key: "endividamento",
    label: "Gestão do Endividamento",
    title: "Gestão do Endividamento",
    description: "Projeção da dívida, pressão e cobertura.",
  },
  {
    key: "precificacao",
    label: "Precificação",
    title: "Precificação",
    description: "Rateio gerencial de despesas por peça.",
  },
];

export const DEFAULT_APP_TAB: AppTabKey = "despesas";

export function isAppTabKey(value: string): value is AppTabKey {
  return APP_TABS.some((tab) => tab.key === value);
}

export function findAppTab(key: AppTabKey): AppTab {
  return APP_TABS.find((tab) => tab.key === key) ?? APP_TABS[0];
}
