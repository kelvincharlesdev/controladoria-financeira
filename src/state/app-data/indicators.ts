import {
  buildManagerialMonthlySeries,
  canonicalIndicatorKey,
  indicatorSnapshot,
  INDICATOR_COLUMNS,
  managerialTrend,
  monthlyIndicatorPoints,
  normalizeIndicatorHistory,
  solvencyPercentage,
  type IndicatorKey,
} from "@/core/domain";
import { formatCurrency, formatNumber, formatPercent } from "@/core/format";
import type { AppData, Indicator } from "@/types";

export type IndicatorTone = "blue" | "indigo" | "green" | "yellow" | "red";
export type IndicatorInsightLevel = "good" | "warning" | "critical";
export type IndicatorRange = 8 | 12 | 24 | 52;
export type IndicatorHistoryMode = "weekly" | "monthly";

export interface IndicatorKpiCard {
  id: string;
  label: string;
  value: string;
  note: string;
  tone: IndicatorTone;
}

export interface IndicatorTrendModel {
  name: string;
  isSolvency: boolean;
  dates: string[];
  values: number[];
  min: number | null;
  max: number | null;
}

export interface IndicatorInsightModel {
  level: IndicatorInsightLevel;
  title: string;
  text: string;
}

export interface IndicatorHistoryRow {
  label: string;
  values: string[];
}

export interface IndicatorHistoryTable {
  rows: IndicatorHistoryRow[];
  emptyLabel: string;
}

export interface IndicatorHistoryModel {
  columns: readonly { id: IndicatorKey; label: string }[];
  weekly: IndicatorHistoryTable;
  monthly: IndicatorHistoryTable;
}

export interface ManagerialKpiCard {
  label: string;
  value: string;
  note: string;
  tone: IndicatorTone;
}

export interface ManagerialMonthOption {
  index: number;
  month: string;
}

export interface ManagerialChartSeries {
  labels: string[];
  investment: (number | null)[];
  debt: (number | null)[];
}

export interface ManagerialIndicatorsModel {
  monthOptions: ManagerialMonthOption[];
  selectedMonth: number | null;
  kpis: ManagerialKpiCard[];
  chart: ManagerialChartSeries | null;
  insights: IndicatorInsightModel[];
  emptyLabel: string | null;
}

export interface IndicatorsView {
  indicatorOptions: { id: string; name: string }[];
  selectedIndicatorId: string | null;
  kpis: IndicatorKpiCard[];
  trend: IndicatorTrendModel | null;
  insights: IndicatorInsightModel[];
  history: IndicatorHistoryModel;
  managerial: ManagerialIndicatorsModel;
}

export interface IndicatorsFilters {
  indicatorId: string | null;
  range: IndicatorRange;
  historyMode: IndicatorHistoryMode;
  managerialMonth: number | null;
}

const WEEKLY_EMPTY = "Sem histórico semanal disponível.";
const MONTHLY_EMPTY = "Sem fechamentos mensais disponíveis.";
const MANAGERIAL_EMPTY = "Sem base para análise.";

function isSolvency(indicator: Pick<Indicator, "id" | "name">): boolean {
  return canonicalIndicatorKey(indicator) === "solvency";
}

function formatIndicatorDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

function trendTone(
  indicator: Pick<Indicator, "id" | "name" | "min" | "max">,
  status: { key: IndicatorInsightLevel },
  latest: number | null,
): IndicatorTone {
  const solvency = isSolvency(indicator) ? solvencyPercentage(latest) : null;

  if (isSolvency(indicator)) {
    if (solvency === null) return "blue";

    return solvency >= 100 ? "green" : "red";
  }

  const noTarget = indicator.min === null || indicator.max === null;
  if (noTarget) return "blue";

  if (status.key === "good") return "green";
  if (status.key === "warning") return "yellow";

  return "red";
}

function goalText(indicator: Indicator): string {
  if (isSolvency(indicator)) return "Meta gerencial: ≥ 100%";

  const noTarget = indicator.min === null || indicator.max === null;
  if (noTarget) return "Meta gerencial: não definida";

  return `Meta: ${formatNumber(indicator.min)} a ${formatNumber(indicator.max)}`;
}

function kpiValue(indicator: Indicator, latest: number | null): string {
  if (latest === null) return "—";
  if (isSolvency(indicator)) {
    const solvency = solvencyPercentage(latest);

    return `${formatNumber(solvency)}%`;
  }

  return formatNumber(latest);
}

function kpiReading(
  indicator: Indicator,
  status: { label: string },
  latest: number | null,
): string {
  if (!isSolvency(indicator)) return status.label;

  const solvency = solvencyPercentage(latest);
  if (solvency === null) return "Sem dados";

  return solvency >= 100 ? "Meta atingida" : "Abaixo da meta";
}

function buildIndicatorKpis(indicators: readonly Indicator[]): IndicatorKpiCard[] {
  return indicators.map((indicator) => {
    const snapshot = indicatorSnapshot(indicator);
    const weeklyText =
      snapshot.weeklyVar === null
        ? "Sem semana anterior"
        : `${snapshot.weeklyVar >= 0 ? "↑" : "↓"} ${formatPercent(Math.abs(snapshot.weeklyVar))} vs semana anterior`;
    const monthlyText =
      snapshot.monthlyVar === null
        ? "Sem fechamento anterior"
        : `${snapshot.monthlyVar >= 0 ? "↑" : "↓"} ${formatPercent(Math.abs(snapshot.monthlyVar))} vs mês anterior`;
    const note = `${goalText(indicator)}\n${weeklyText}\n${monthlyText}\n${kpiReading(
      indicator,
      snapshot.status,
      snapshot.latest,
    )}`;

    return {
      id: indicator.id,
      label: indicator.name,
      value: kpiValue(indicator, snapshot.latest),
      note,
      tone: trendTone(indicator, snapshot.status, snapshot.latest),
    };
  });
}

function buildTrend(indicator: Indicator, range: number): IndicatorTrendModel {
  const snapshot = indicatorSnapshot(indicator);
  const points = snapshot.history.slice(-range);
  const solvency = isSolvency(indicator);

  return {
    name: indicator.name,
    isSolvency: solvency,
    dates: points.map((point) => point.date.toISOString()),
    values: points.map((point) =>
      solvency ? (solvencyPercentage(point.value) ?? point.value) : point.value,
    ),
    min: indicator.min,
    max: indicator.max,
  };
}

function buildExecutiveInsights(indicators: readonly Indicator[]): IndicatorInsightModel[] {
  const snapshots = indicators.map((indicator) => ({
    indicator,
    snapshot: indicatorSnapshot(indicator),
  }));
  const items: IndicatorInsightModel[] = [];
  const critical = snapshots.filter(
    (entry) =>
      entry.snapshot.latest !== null &&
      entry.indicator.min !== null &&
      entry.snapshot.status.key === "critical",
  );
  const warning = snapshots.filter(
    (entry) =>
      entry.snapshot.latest !== null &&
      entry.indicator.min !== null &&
      entry.snapshot.status.key === "warning",
  );
  const good = snapshots.filter(
    (entry) =>
      entry.snapshot.latest !== null &&
      entry.indicator.min !== null &&
      entry.snapshot.status.key === "good",
  );

  if (critical.length) {
    const entry = critical[0];
    items.push({
      level: "critical",
      title: `${entry.indicator.name} requer atenção prioritária`,
      text: `Último valor ${formatNumber(entry.snapshot.latest)}, frente à meta de ${formatNumber(
        entry.indicator.min,
      )} a ${formatNumber(entry.indicator.max)}.${
        entry.snapshot.weeklyVar === null
          ? ""
          : ` Variação semanal de ${formatPercent(entry.snapshot.weeklyVar)}.`
      }`,
    });
  } else if (warning.length) {
    const entry = warning[0];
    items.push({
      level: "warning",
      title: `${entry.indicator.name} em atenção`,
      text: `Último valor ${formatNumber(entry.snapshot.latest)}. ${entry.snapshot.status.label}.${
        entry.snapshot.weeklyVar === null
          ? ""
          : ` Movimento semanal de ${formatPercent(entry.snapshot.weeklyVar)}.`
      }`,
    });
  } else if (good.length) {
    items.push({
      level: "good",
      title: "Liquidez sem criticidade imediata",
      text: `Os ${good.length} indicadores com dados válidos estão enquadrados ou em condição gerencial favorável na última medição.`,
    });
  }

  const comparable = snapshots.filter(
    (entry) =>
      entry.indicator.min !== null &&
      entry.snapshot.latest !== null &&
      entry.snapshot.previous !== null,
  );
  if (comparable.length) {
    const improving = comparable.filter((entry) => entry.snapshot.weeklyTrend.key === "good");
    const worsening = comparable.filter((entry) => entry.snapshot.weeklyTrend.key !== "good");

    if (improving.length) {
      items.push({
        level: "good",
        title: "Melhora semanal",
        text: `${improving.map((entry) => entry.indicator.name).join(", ")} ${
          improving.length === 1 ? "apresenta" : "apresentam"
        } movimento gerencial favorável frente à medição anterior.`,
      });
    }

    if (worsening.length) {
      items.push({
        level: worsening.some((entry) => entry.snapshot.weeklyTrend.key === "critical")
          ? "critical"
          : "warning",
        title: "Movimento a acompanhar",
        text: `${worsening.map((entry) => entry.indicator.name).join(", ")} ${
          worsening.length === 1 ? "merece" : "merecem"
        } acompanhamento pela evolução semanal em relação à faixa definida.`,
      });
    }
  }

  const monthlyComparable = snapshots.filter(
    (entry) => entry.snapshot.currentMonth !== null && entry.snapshot.previousMonth !== null,
  );
  if (monthlyComparable.length) {
    const largest = [...monthlyComparable].sort(
      (a, b) => Math.abs(b.snapshot.monthlyVar ?? 0) - Math.abs(a.snapshot.monthlyVar ?? 0),
    )[0];
    const current = largest.snapshot.currentMonth!;
    const previous = largest.snapshot.previousMonth!;

    items.push({
      level: managerialTrend(largest.indicator, current.close, previous.close).key,
      title: "Maior movimento mensal",
      text: `${largest.indicator.name}: ${formatNumber(previous.close)} em ${
        previous.label
      } para ${formatNumber(current.close)} em ${current.label} (${formatPercent(
        largest.snapshot.monthlyVar,
      )}).`,
    });
  }

  return items.slice(0, 4);
}

function historyValue(key: IndicatorKey, value: number | undefined): string {
  if (value === undefined) return "—";
  if (key === "solvency") return `${formatNumber(solvencyPercentage(value))}%`;

  return formatNumber(value);
}

function buildHistoryTables(indicators: readonly Indicator[]): IndicatorHistoryModel {
  const weeklyMap = new Map<
    string,
    { date: Date; values: Partial<Record<IndicatorKey, number>> }
  >();
  const monthlyMap = new Map<
    string,
    { date: Date; label: string; values: Partial<Record<IndicatorKey, number>> }
  >();

  indicators.forEach((indicator) => {
    const key = canonicalIndicatorKey(indicator);
    if (!key) return;

    normalizeIndicatorHistory(indicator).forEach((point) => {
      const day = point.date.toISOString().slice(0, 10);
      const bucket = weeklyMap.get(day) ?? { date: point.date, values: {} };
      bucket.values[key] = point.value;
      weeklyMap.set(day, bucket);
    });

    monthlyIndicatorPoints(indicator).forEach((point) => {
      const bucket = monthlyMap.get(point.key) ?? {
        date: point.date,
        label: point.label,
        values: {},
      };
      bucket.values[key] = point.close;
      monthlyMap.set(point.key, bucket);
    });
  });

  const weeklyRows = [...weeklyMap.values()]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 24)
    .map((row) => ({
      label: formatIndicatorDate(row.date),
      values: INDICATOR_COLUMNS.map((column) => historyValue(column.id, row.values[column.id])),
    }));
  const monthlyRows = [...monthlyMap.values()]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .map((row) => ({
      label: row.label,
      values: INDICATOR_COLUMNS.map((column) => historyValue(column.id, row.values[column.id])),
    }));

  return {
    columns: INDICATOR_COLUMNS,
    weekly: { rows: weeklyRows, emptyLabel: WEEKLY_EMPTY },
    monthly: { rows: monthlyRows, emptyLabel: MONTHLY_EMPTY },
  };
}

function comparePressure(
  previous: { month: string } | null,
  current: number | null,
  prior: number | null | undefined,
): string {
  if (!previous || current === null || prior === null || prior === undefined) {
    return "Sem mês anterior para comparação";
  }

  const delta = current - prior;
  const arrow = delta > 0 ? "↑" : delta < 0 ? "↓" : "→";
  const singular = Math.abs(delta) === 0.01;

  return `${previous.month}: ${formatPercent(prior)} · ${arrow} ${formatPercent(
    Math.abs(delta),
  )} ponto${singular ? "" : "s"} percentual${singular ? "" : "is"}`;
}

function buildManagerial(
  data: Pick<AppData, "revenue" | "expenseGroups" | "budgetGroups">,
  selectedMonth: number | null,
): ManagerialIndicatorsModel {
  const rows = buildManagerialMonthlySeries({
    revenue: data.revenue,
    expenseGroups: data.expenseGroups,
    budgetGroups: data.budgetGroups,
  });
  const closed = rows.filter((row) => row.revenue > 0);

  if (!closed.length) {
    return {
      monthOptions: [],
      selectedMonth: null,
      kpis: [],
      chart: null,
      insights: [],
      emptyLabel: MANAGERIAL_EMPTY,
    };
  }

  const selected =
    selectedMonth !== null && closed.some((row) => row.index === selectedMonth)
      ? selectedMonth
      : closed[closed.length - 1].index;
  const latest = closed.find((row) => row.index === selected) ?? closed[closed.length - 1];
  const previous = [...closed].reverse().find((row) => row.index < latest.index) ?? null;

  const investmentPressureReading =
    latest.investmentPressure === null
      ? "Sem base para análise."
      : latest.investmentPressure < 0.02
        ? "Abaixo da faixa de intensidade sobre o faturamento; avaliar ritmo e cronograma, separadamente da aderência ao orçamento."
        : latest.investmentPressure <= 0.05
          ? "Dentro da faixa de intensidade sobre o faturamento; a aderência ao orçamento é analisada separadamente no indicador Investimentos x orçamento."
          : "Acima da faixa de intensidade sobre o faturamento; revisar concentração e cronograma, sem confundir esta leitura com estouro orçamentário.";
  const sustainableLoanPressure =
    latest.revenue > 0 ? Math.max(0, latest.generationBeforeDebt ?? 0) / latest.revenue : null;
  const debtCoverage = latest.debtCoverage;
  const debtStatus =
    latest.debtPressure === null || latest.debtService <= 0
      ? "neutral"
      : debtCoverage !== null && debtCoverage >= 1
        ? "good"
        : "critical";

  const kpis: ManagerialKpiCard[] = [
    {
      label: "Pressão dos investimentos",
      value: latest.investmentPressure === null ? "—" : formatPercent(latest.investmentPressure),
      note: `Meta gerencial de pressão: 2% a 5% do faturamento\nAnálise: ${investmentPressureReading}\nComparativo: ${comparePressure(
        previous,
        latest.investmentPressure,
        previous?.investmentPressure,
      )}`,
      tone: "indigo",
    },
    {
      label: "Pressão sobre empréstimos",
      value: latest.debtPressure === null ? "—" : formatPercent(latest.debtPressure),
      note: `Meta gerencial dinâmica: ≤ ${
        sustainableLoanPressure === null ? "—" : formatPercent(sustainableLoanPressure)
      } do faturamento (capacidade gerada no mês)\nComposição: Rotativo + principal/amortização + juros de empréstimos\nLeitura: ${
        latest.debtPressure === null
          ? "Sem base para análise."
          : `${formatPercent(latest.debtPressure)} do faturamento do mês foi destinado ao pagamento de empréstimos.`
      }\n${latest.month}: ${formatCurrency(latest.debtService)} destinados aos empréstimos\nComparativo: ${comparePressure(
        previous,
        latest.debtPressure,
        previous?.debtPressure,
      )}`,
      tone: "indigo",
    },
  ];

  const chart: ManagerialChartSeries = {
    labels: closed.map((row) => row.month.slice(0, 3)),
    investment: closed.map((row) =>
      row.investmentPressure === null ? null : row.investmentPressure * 100,
    ),
    debt: closed.map((row) => (row.debtPressure === null ? null : row.debtPressure * 100)),
  };

  const insights: IndicatorInsightModel[] = [];
  if (previous) {
    const investmentDelta = (latest.investmentPressure ?? 0) - (previous.investmentPressure ?? 0);
    insights.push({
      level: investmentDelta > 0 ? "warning" : "good",
      title:
        investmentDelta > 0
          ? "Pressão dos investimentos aumentou"
          : investmentDelta < 0
            ? "Pressão dos investimentos recuou"
            : "Pressão dos investimentos estável",
      text: `${previous.month}: ${formatPercent(
        previous.investmentPressure,
      )} → ${latest.month}: ${formatPercent(latest.investmentPressure)} (${
        investmentDelta >= 0 ? "+" : "-"
      }${formatPercent(Math.abs(investmentDelta))} ponto${
        Math.abs(investmentDelta) === 0.01 ? "" : "s"
      } percentual${Math.abs(investmentDelta) === 0.01 ? "" : "is"}).`,
    });

    const debtDelta = (latest.debtPressure ?? 0) - (previous.debtPressure ?? 0);
    insights.push({
      level: debtDelta > 0 ? "warning" : "good",
      title:
        debtDelta > 0
          ? "Pressão sobre empréstimos aumentou"
          : debtDelta < 0
            ? "Pressão sobre empréstimos recuou"
            : "Pressão sobre empréstimos estável",
      text: `${previous.month}: ${formatPercent(previous.debtPressure)} → ${
        latest.month
      }: ${formatPercent(latest.debtPressure)} (${debtDelta >= 0 ? "+" : "-"}${formatPercent(
        Math.abs(debtDelta),
      )} ponto${Math.abs(debtDelta) === 0.01 ? "" : "s"} percentual${
        Math.abs(debtDelta) === 0.01 ? "" : "is"
      }).`,
    });
  }

  if (latest.investmentCoverage !== null) {
    if (latest.investmentCoverage < 0) {
      insights.push({
        level: "critical",
        title: "Investimentos sem cobertura pela geração",
        text: `Em ${latest.month}, a geração antes dos investimentos ficou negativa.`,
      });
    } else if (latest.investmentCoverage < 1) {
      insights.push({
        level: "warning",
        title: "Cobertura parcial dos investimentos",
        text: `Em ${latest.month}, a geração antes dos investimentos cobriu ${formatPercent(
          latest.investmentCoverage,
        )} do valor investido.`,
      });
    } else {
      insights.push({
        level: "good",
        title: "Investimentos cobertos pela geração",
        text: `Em ${latest.month}, a geração antes dos investimentos representou ${formatNumber(
          latest.investmentCoverage,
        )}x o valor investido.`,
      });
    }
  }

  insights.push({
    level: debtStatus === "good" ? "good" : "critical",
    title: "Leitura da dívida inclui o Rotativo",
    text: `Serviço da dívida em ${latest.month}: ${formatCurrency(
      latest.debtService,
    )} = Rotativo ${formatCurrency(latest.revolvingDebt)} + principal/amortização ${formatCurrency(
      latest.loanPrincipal,
    )} + juros de empréstimos ${formatCurrency(latest.loanInterest)}. A cobertura gerencial é ${
      latest.debtCoverage !== null && latest.debtCoverage > 0
        ? `${formatNumber(latest.debtCoverage)}x`
        : "0,00x"
    }.`,
  });

  return {
    monthOptions: closed.map((row) => ({ index: row.index, month: row.month })),
    selectedMonth: latest.index,
    kpis,
    chart,
    insights: insights.slice(0, 4),
    emptyLabel: null,
  };
}

function resolveIndicator(indicators: readonly Indicator[], selectedId: string | null) {
  if (!indicators.length) return null;
  if (selectedId !== null) {
    const byKey = indicators.find((indicator) => canonicalIndicatorKey(indicator) === selectedId);
    if (byKey) return byKey;

    const byId = indicators.find((indicator) => indicator.id === selectedId);
    if (byId) return byId;
  }

  return indicators[0];
}

export function buildIndicatorsView(
  data: Pick<AppData, "indicators" | "revenue" | "expenseGroups" | "budgetGroups">,
  filters: IndicatorsFilters,
): IndicatorsView {
  const indicator = resolveIndicator(data.indicators, filters.indicatorId);
  const selectedKey = indicator ? canonicalIndicatorKey(indicator) : null;

  return {
    indicatorOptions: INDICATOR_COLUMNS.map((column) => ({ id: column.id, name: column.label })),
    selectedIndicatorId: selectedKey ?? indicator?.id ?? null,
    kpis: buildIndicatorKpis(data.indicators),
    trend: indicator ? buildTrend(indicator, filters.range) : null,
    insights: buildExecutiveInsights(data.indicators),
    history: buildHistoryTables(data.indicators),
    managerial: buildManagerial(data, filters.managerialMonth),
  };
}
