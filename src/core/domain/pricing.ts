import { normalizeText, sum } from "@/core/format";
import { MONTHS } from "@/types";

import type { ExpenseGroup, PricingCompositionGroup, PricingScenario } from "@/types";
import type { MonthRange } from "./month-selection";

export const PRICE_LABOR_CATEGORIES: ReadonlySet<string> = new Set(
  [
    "13º Salário",
    "Acordos e Processos Trabalhistas",
    "Adiantamento",
    "Assistência Médica",
    "Cursos e Desenvolvimento Profissional",
    "Eventos Internos e Confraternizações",
    "Férias",
    "FGTS",
    "FGTS MULTA RESCISORIA",
    "INSS",
    "IRRF",
    "Multas de Trânsito",
    "Outros Benefícios",
    "Rescisões",
    "Retirada Pro Labore",
    "Salários",
    "Seguro de Vida",
    "Vale Gás",
    "Vale Transporte",
  ].map(normalizeText),
);

export const PRICE_OTHER_CATEGORIES: Readonly<Record<string, readonly string[]>> = {
  "Despesas Administrativas": [
    "Advogados",
    "Água e Esgoto",
    "Aluguel",
    "Alvarás e Licenças",
    "Análise de Crédito",
    "Assinaturas e Serviços Digitais",
    "Certidões e Documentos",
    "Condomínio",
    "Consultorias",
    "Contabilidade",
    "Despesas com Veículos - Combustível",
    "Direitos Autorais",
    "Doações e Contribuições",
    "Domínio e Hospedagem",
    "Energia Elétrica",
    "EPI",
    "Fretes e Transportes",
    "Gestão de RH",
    "Internet",
    "IPTU",
    "Limpeza",
    "Manutenção de Imobilizado",
    "Manutenção de Veículos",
    "Mão de Obra Temporária",
    "Material de Escritório",
    "Recuperação de Crédito",
    "Segurança",
    "Segurança do Trabalho",
    "Seguros",
    "Sistemas",
    "Suprimento de caixa",
    "Taxas de Serviços Financeiros",
    "Telefonia",
  ],
  "Despesas de Vendas e Marketing": [
    "Bonificações",
    "Brindes",
    "Despesas de Viagens",
    "Eventos e Ações Comerciais",
    "Marketing",
    "Softwares e Assinaturas de Marketing",
    "Taxas de Operadoras de Cartão",
    "Trafego Pago",
  ],
  "Despesas Diretas": [
    "Desenvolvimento de Produto",
    "Frete",
    "Insumos de Produção",
    "Manutenção de Equipamentos de Produção",
    "Mão de Obra Terceirizada - Oficinas(CONTABILIDADE)",
    "Mão de Obra Terceirizada - Oficinas(DAS)",
    "Modelagem e Prototipagem",
  ],
  "Despesas Financeiras / Bancos": [
    "Juros de Emprestimos Rotativo",
    "Juros e Multas",
    "Juros sobre Empréstimos",
    "Pagamento de Empréstimos",
    "Tarifas Bancárias",
    "Taxas de Antecipação de Recebíveis",
  ],
  "Devoluções de Vendas": ["Devoluções de Vendas de Mercadoria"],
  "Impostos e Taxas": [
    "COFINS",
    "Contribuição Social",
    "DIFAL (ICMS Diferencial de Alíquota)",
    "ICMS",
    "IOF",
    "IPVA",
    "IRPJ",
    "ISS",
    "PIS",
    "Simples Nacional (DAS)",
  ],
  Investimento: [
    "Consórcios a Contemplar",
    "Equipamentos de Informática",
    "Holding",
    "Instalações",
    "Máquinas e Equipamentos",
    "Móveis e Utensílios",
    "Veículos",
  ],
};

const PRICE_OTHER_CATEGORY_LOOKUP = new Map(
  Object.entries(PRICE_OTHER_CATEGORIES).map(([group, categories]) => [
    normalizeText(group),
    new Set(categories.map(normalizeText)),
  ]),
);

export function isPriceLaborCategory(item: Pick<ExpenseGroup, "dre" | "category">): boolean {
  return (
    normalizeText(item.dre) === normalizeText("Despesas com Pessoal") &&
    PRICE_LABOR_CATEGORIES.has(normalizeText(item.category))
  );
}

export function isPriceOtherCategory(item: Pick<ExpenseGroup, "dre" | "category">): boolean {
  const group = normalizeText(item.dre);
  const category = normalizeText(item.category);

  if (group === normalizeText("Despesas com Pessoal")) return false;

  const allowed = PRICE_OTHER_CATEGORY_LOOKUP.get(group);

  return Boolean(allowed && allowed.has(category));
}

export function laborPricingItems(
  groups: readonly ExpenseGroup[],
): ExpenseGroup[] {
  return groups.filter(isPriceLaborCategory);
}

export function otherPricingItems(
  groups: readonly ExpenseGroup[],
): ExpenseGroup[] {
  return groups.filter(isPriceOtherCategory);
}

export function pricingPeriodTotal(
  items: readonly ExpenseGroup[],
  range: MonthRange,
): number {
  return items.reduce(
    (total, item) =>
      total + sum(range.months.map((month) => Number(item.actual?.[MONTHS.indexOf(month)] || 0))),
    0,
  );
}

export interface PricingTotals {
  labor: ExpenseGroup[];
  other: ExpenseGroup[];
  laborTotal: number;
  otherTotal: number;
  laborAverage: number;
  otherAverage: number;
}

export function pricingForRange(
  groups: readonly ExpenseGroup[],
  range: MonthRange,
): PricingTotals {
  const labor = laborPricingItems(groups);
  const other = otherPricingItems(groups);
  const laborTotal = pricingPeriodTotal(labor, range);
  const otherTotal = pricingPeriodTotal(other, range);
  const count = range.months.length;

  return {
    labor,
    other,
    laborTotal,
    otherTotal,
    laborAverage: count > 0 ? laborTotal / count : 0,
    otherAverage: count > 0 ? otherTotal / count : 0,
  };
}

export const PRICE_SCENARIOS = [5000, 5500, 5800, 6000, 6800, 7500] as const;

export function pricingScenarios(average: number): PricingScenario[] {
  return PRICE_SCENARIOS.map((pieces, index) => ({
    pieces,
    costPerPiece: pieces > 0 ? average / pieces : 0,
    highlighted: index === 3,
  }));
}

export function pricingComposition(
  groups: readonly ExpenseGroup[],
  range: MonthRange,
): PricingCompositionGroup[] {
  const labor = laborPricingItems(groups);
  const other = otherPricingItems(groups);

  const buildGroup = (
    key: string,
    name: string,
    items: readonly ExpenseGroup[],
  ): PricingCompositionGroup | null => {
    const categories = items
      .map((item) => ({
        name: item.category,
        total: pricingPeriodTotal([item], range),
      }))
      .filter((category) => category.total !== 0)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

    const total = categories.reduce((groupTotal, category) => groupTotal + category.total, 0);

    if (total === 0) return null;

    return { key, name, total, categories };
  };

  const composition: PricingCompositionGroup[] = [];
  const laborGroup = buildGroup("price-group-0", "Despesas com Pessoal", labor);
  if (laborGroup) composition.push(laborGroup);

  Object.keys(PRICE_OTHER_CATEGORIES).forEach((name, index) => {
    const items = other.filter(
      (item) => normalizeText(item.dre) === normalizeText(name),
    );
    const group = buildGroup(`price-group-${index + 1}`, name, items);
    if (group) composition.push(group);
  });

  return composition;
}
