import * as XLSX from "xlsx";

import { normalizeText, sum, toNumber } from "@/core/format";
import {
  MONTHS,
  type MonthName,
  type ParsedRevenue,
  type ParserDiagnostic,
  type ParserResult,
  type RevenueChannel,
  type RevenueMonth,
  type RevenueReconciliation,
  type RevenueTargetMapping,
  type TargetReconciliation,
} from "@/types";

import { monthIndexFromValue } from "./dates";
import { findSheet } from "./sheet-matching";

const EXPECTED_SHEET = "Faturamento por Canal de Venda";

const LEGACY_CHANNEL_ALIASES = new Map<string, string[]>([
  ["atacado", ["venda atacado - revendedores"]],
  ["atacado online", ["venda atacado online"]],
  ["e-commerce", ["venda e-commerce", "venda market place"]],
  ["varejo", ["venda showroom - loja passos"]],
  ["outlet", ["outras receitas"]],
  ["palmas", ["venda palmas"]],
]);

interface ChannelSpec {
  index: number;
  label: string;
  key: string;
  targetIndex: number;
}

interface MonthRow {
  month: MonthName;
  monthIndex: number;
  revenue: number;
  target: number | null;
  difference: number | null;
  sumChannels: number;
  channelValues: { channel: string; key: string; revenue: number; target: number | null }[];
}

function matrixFor(workbook: XLSX.WorkBook, sheetName: string): unknown[][] {
  return XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    defval: null,
  });
}

function buildResult(
  monthRows: MonthRow[],
  channelSpecs: ChannelSpec[],
  hasTargets: boolean,
  targetMapping: RevenueTargetMapping[],
  targetReconciliation: TargetReconciliation[],
  sourceLayout: string,
): ParsedRevenue {
  const months = monthRows.map((row) => row.month);
  const totals: RevenueMonth[] = monthRows.map((row) => ({
    month: row.month,
    target: row.target,
    revenue: row.revenue,
  }));
  const channels: RevenueChannel[] = channelSpecs.map((spec) => ({
    channel: spec.label,
    months: monthRows.map((row) => {
      const item = row.channelValues.find((value) => value.key === spec.key);
      const target = item?.target ?? null;
      const revenue = Number(item?.revenue || 0);

      return {
        month: row.month,
        target,
        revenue,
      };
    }),
  }));
  const reconciliation: RevenueReconciliation[] = monthRows.map((row) => ({
    month: row.month,
    total: row.revenue,
    channelsTotal: row.sumChannels,
    difference: row.revenue - row.sumChannels,
  }));

  return {
    months,
    channels,
    totals,
    hasTargets,
    sourceLayout,
    targetMapping,
    targetReconciliation,
    reconciliation,
  };
}

function parseTwoBlockLayout(matrix: unknown[][]): ParsedRevenue | null {
  const monthlyHeaders: { index: number; monthCol: number; totalCol: number }[] = [];

  matrix.forEach((row, index) => {
    const values = (row ?? []).map(normalizeText);
    const monthCol = values.findIndex((value) => value === "mes");
    const totalCol = values.findIndex((value) => value === "total");

    if (monthCol >= 0 && totalCol > monthCol) {
      monthlyHeaders.push({ index, monthCol, totalCol });
    }
  });

  if (monthlyHeaders.length < 2) return null;

  const actualHeader = monthlyHeaders[0];
  const targetHeader =
    monthlyHeaders.find((header) => header.index > actualHeader.index) ?? monthlyHeaders[1];
  const header = matrix[actualHeader.index] ?? [];
  const targetHeaderRow = matrix[targetHeader.index] ?? [];

  const channelSpecs: ChannelSpec[] = [];
  for (let c = actualHeader.monthCol + 1; c < actualHeader.totalCol; c++) {
    const label = header[c] === null || header[c] === undefined ? "" : String(header[c]).trim();
    const key = normalizeText(label);
    if (!label || !key) continue;
    const targetIndex = targetHeaderRow.findIndex((value) => normalizeText(value) === key);
    channelSpecs.push({ index: c, label, key, targetIndex });
  }

  if (!channelSpecs.length) return null;

  const actualByMonth = new Map<number, unknown[]>();
  for (let r = actualHeader.index + 1; r < targetHeader.index; r++) {
    const row = matrix[r] ?? [];
    const monthIndex = monthIndexFromValue(row[actualHeader.monthCol]);
    if (monthIndex < 0) continue;
    if (!actualByMonth.has(monthIndex)) actualByMonth.set(monthIndex, row);
  }

  const targetByMonth = new Map<number, unknown[]>();
  for (let r = targetHeader.index + 1; r < matrix.length; r++) {
    const row = matrix[r] ?? [];
    const monthIndex = monthIndexFromValue(row[targetHeader.monthCol]);
    if (monthIndex < 0) continue;
    if (!targetByMonth.has(monthIndex)) targetByMonth.set(monthIndex, row);
  }

  const monthRows: MonthRow[] = [];
  const targetReconciliation: TargetReconciliation[] = [];

  for (let monthIndex = 0; monthIndex < MONTHS.length; monthIndex++) {
    const row = actualByMonth.get(monthIndex) ?? null;
    const targetRowForMonth = targetByMonth.get(monthIndex) ?? null;
    if (!row && !targetRowForMonth) continue;

    const channelValues = channelSpecs.map((spec) => ({
      channel: spec.label,
      key: spec.key,
      revenue: row ? Math.abs(toNumber(row[spec.index])) : 0,
      target:
        targetRowForMonth && spec.targetIndex >= 0
          ? Math.abs(toNumber(targetRowForMonth[spec.targetIndex]))
          : null,
    }));
    const sumChannels = sum(channelValues.map((item) => item.revenue));
    const explicitTotal = row ? Math.abs(toNumber(row[actualHeader.totalCol])) : 0;
    const revenue = explicitTotal || sumChannels;
    if (revenue <= 0 && sumChannels <= 0 && !targetRowForMonth) continue;

    const explicitTarget = targetRowForMonth
      ? Math.abs(toNumber(targetRowForMonth[targetHeader.totalCol]))
      : 0;
    const mappedTarget = sum(channelValues.map((item) => Number(item.target || 0)));
    const target = targetRowForMonth ? explicitTarget || mappedTarget : null;

    monthRows.push({
      month: MONTHS[monthIndex],
      monthIndex,
      revenue,
      target,
      difference: target === null ? null : revenue - target,
      sumChannels,
      channelValues,
    });

    if (targetRowForMonth) {
      targetReconciliation.push({
        month: MONTHS[monthIndex],
        mappedTarget,
        totalTarget: target ?? 0,
        difference: (target ?? 0) - mappedTarget,
      });
    }
  }

  if (!monthRows.length) return null;

  return buildResult(
    monthRows,
    channelSpecs,
    targetByMonth.size > 0,
    channelSpecs.map((spec) => ({ channel: spec.label, sourceRows: [spec.label] })),
    targetReconciliation,
    "monthly-matrix-with-goals-v2",
  );
}

function parseSimpleMatrix(matrix: unknown[][]): ParsedRevenue | null {
  const simpleHeaderIndex = matrix.findIndex((row) => {
    const values = (row ?? []).map(normalizeText);
    return values.includes("mes") && values.includes("total") && values.filter(Boolean).length >= 3;
  });

  if (simpleHeaderIndex < 0) return null;

  const header = matrix[simpleHeaderIndex] ?? [];
  const monthCol = header.findIndex((value) => normalizeText(value) === "mes");
  const totalCol = header.findIndex((value) => normalizeText(value) === "total");

  const channelSpecs: ChannelSpec[] = header
    .map((value, index) => ({
      index,
      label: value === null || value === undefined ? "" : String(value).trim(),
      key: normalizeText(value),
      targetIndex: -1,
    }))
    .filter(
      (spec) =>
        spec.index !== monthCol &&
        spec.index !== totalCol &&
        spec.label &&
        spec.key !== "mes" &&
        spec.key !== "total",
    );

  if (monthCol < 0 || !channelSpecs.length) return null;

  const goalsHeaderIndex = matrix.findIndex(
    (row, rowIndex) =>
      rowIndex > simpleHeaderIndex &&
      (row ?? []).some((value) => normalizeText(value) === "canais de venda e metas"),
  );

  let targetsByChannel: Map<string, number[]> | null = null;
  let totalTargetsByMonth: number[] | null = null;
  let targetReconciliation: TargetReconciliation[] = [];
  const targetMapping: RevenueTargetMapping[] = [];

  if (goalsHeaderIndex >= 0) {
    const goalsHeader = matrix[goalsHeaderIndex] ?? [];
    const goalsChannelCol = goalsHeader.findIndex(
      (value) => normalizeText(value) === "canais de venda e metas",
    );
    const goalsMonthCols = goalsHeader
      .map((value, index) => ({ index, monthIndex: monthIndexFromValue(value) }))
      .filter((item) => item.monthIndex >= 0);

    const goalRows = new Map<string, { label: string; values: number[] }>();
    let totalGoalRow: number[] | null = null;

    if (goalsChannelCol >= 0 && goalsMonthCols.length) {
      for (let r = goalsHeaderIndex + 1; r < matrix.length; r++) {
        const rawLabel = matrix[r]?.[goalsChannelCol];
        if (!rawLabel) continue;
        const key = normalizeText(rawLabel);
        if (!key) continue;

        const values = Array(MONTHS.length).fill(0);
        goalsMonthCols.forEach(({ index, monthIndex }) => {
          values[monthIndex] = Math.abs(toNumber(matrix[r]?.[index]));
        });

        if (key.includes("total kimika") && key.includes("receita bruta")) {
          totalGoalRow = values;
        } else {
          goalRows.set(key, { label: String(rawLabel).trim(), values });
        }
      }
    }

    const resolveGoalRow = (wantedKey: string) => {
      if (goalRows.has(wantedKey)) return goalRows.get(wantedKey) ?? null;

      for (const [key, row] of goalRows.entries()) {
        if (key === wantedKey || key.includes(wantedKey) || wantedKey.includes(key)) {
          return row;
        }
      }

      return null;
    };

    targetsByChannel = new Map();
    channelSpecs.forEach((spec) => {
      const aliasesForChannel = LEGACY_CHANNEL_ALIASES.get(spec.key) ?? [];
      const matchedRows = aliasesForChannel
        .map(resolveGoalRow)
        .filter((row): row is { label: string; values: number[] } => Boolean(row));

      if (!matchedRows.length) return;

      const values = Array(MONTHS.length).fill(0);
      matchedRows.forEach((row) => {
        row.values.forEach((value, index) => {
          values[index] += Number(value || 0);
        });
      });

      targetsByChannel?.set(spec.key, values);
      targetMapping.push({
        channel: spec.label,
        sourceRows: matchedRows.map((row) => row.label),
      });
    });

    if (totalGoalRow) {
      totalTargetsByMonth = totalGoalRow;
    } else if (targetsByChannel.size) {
      totalTargetsByMonth = Array(MONTHS.length).fill(0);
      [...targetsByChannel.values()].forEach((values) => {
        values.forEach((value, index) => {
          totalTargetsByMonth![index] += Number(value || 0);
        });
      });
    }

    if (totalTargetsByMonth && targetsByChannel.size) {
      targetReconciliation = MONTHS.map((month, monthIndex) => {
        const mappedTarget = sum(
          [...targetsByChannel!.values()].map((values) => Number(values[monthIndex] || 0)),
        );
        const totalTarget = Number(totalTargetsByMonth![monthIndex] || 0);

        return {
          month,
          mappedTarget,
          totalTarget,
          difference: totalTarget - mappedTarget,
        };
      });
    }
  }

  const monthRows: MonthRow[] = [];

  for (let r = simpleHeaderIndex + 1; r < matrix.length; r++) {
    if (goalsHeaderIndex >= 0 && r >= goalsHeaderIndex) break;

    const row = matrix[r] ?? [];
    const monthIndex = monthIndexFromValue(row[monthCol]);
    if (monthIndex < 0) continue;

    const channelValues = channelSpecs.map((spec) => ({
      channel: spec.label,
      key: spec.key,
      revenue: Math.abs(toNumber(row[spec.index])),
      target: targetsByChannel?.has(spec.key)
        ? Number(targetsByChannel.get(spec.key)?.[monthIndex] || 0)
        : null,
    }));
    const sumChannels = sum(channelValues.map((item) => item.revenue));
    const explicitTotal = totalCol >= 0 ? Math.abs(toNumber(row[totalCol])) : 0;
    const revenue = explicitTotal || sumChannels;
    const target = totalTargetsByMonth ? Number(totalTargetsByMonth[monthIndex] || 0) : null;
    const hasChannelTarget = channelValues.some(
      (item) => item.target !== null && Math.abs(Number(item.target) || 0) > 0,
    );
    const hasTarget = (target !== null && Math.abs(Number(target) || 0) > 0) || hasChannelTarget;

    if (revenue <= 0 && sumChannels <= 0 && !hasTarget) continue;
    if (monthRows.some((item) => item.monthIndex === monthIndex)) continue;

    monthRows.push({
      month: MONTHS[monthIndex],
      monthIndex,
      revenue,
      target,
      difference: target === null ? null : revenue - target,
      sumChannels,
      channelValues,
    });
  }

  monthRows.sort((a, b) => a.monthIndex - b.monthIndex);
  if (!monthRows.length) return null;

  const hasTargets = monthRows.some(
    (row) => row.target !== null && Math.abs(Number(row.target) || 0) > 0,
  );

  const filteredChannels = channelSpecs.filter((spec) =>
    monthRows.some((row) => {
      const item = row.channelValues.find((value) => value.key === spec.key);
      return (
        Math.abs(Number(item?.revenue || 0)) > 0 ||
        (item?.target !== null && item?.target !== undefined && Math.abs(item.target) > 0)
      );
    }),
  );

  return buildResult(
    monthRows,
    filteredChannels,
    hasTargets,
    targetMapping,
    targetReconciliation,
    hasTargets ? "monthly-matrix-with-goals" : "monthly-matrix",
  );
}

function parseLegacyBlocks(matrix: unknown[][]): ParsedRevenue | null {
  const headerRowIndex = matrix.findIndex((row) =>
    (row ?? []).some((value) => normalizeText(value) === "canal de venda"),
  );
  if (headerRowIndex < 0) return null;

  const header = matrix[headerRowIndex] ?? [];
  const channelCol = header.findIndex((value) => normalizeText(value) === "canal de venda");
  if (channelCol < 0) return null;

  const monthSpecs: {
    month: MonthName;
    monthIndex: number;
    revenueCol: number;
    targetCol: number | null;
  }[] = [];

  header.forEach((value, revenueCol) => {
    if (normalizeText(value) !== "receita") return;

    let monthIndex = -1;
    for (let c = revenueCol; c >= Math.max(0, revenueCol - 6) && monthIndex < 0; c--) {
      for (let r = headerRowIndex - 1; r >= Math.max(0, headerRowIndex - 4); r--) {
        const candidate = monthIndexFromValue(matrix[r]?.[c]);
        if (candidate >= 0) {
          monthIndex = candidate;
          break;
        }
      }
    }
    if (monthIndex < 0) return;

    let targetCol = -1;
    for (let c = revenueCol; c >= Math.max(0, revenueCol - 6); c--) {
      if (["metas", "meta"].includes(normalizeText(header[c]))) {
        targetCol = c;
        break;
      }
    }

    monthSpecs.push({
      month: MONTHS[monthIndex],
      monthIndex,
      revenueCol,
      targetCol: targetCol >= 0 ? targetCol : null,
    });
  });

  const byMonth = new Map<string, (typeof monthSpecs)[number]>();
  monthSpecs.forEach((spec) => {
    if (!byMonth.has(spec.month)) byMonth.set(spec.month, spec);
  });
  const specs = [...byMonth.values()].sort((a, b) => a.monthIndex - b.monthIndex);
  if (!specs.length) return null;

  const totalRow = matrix.find((row) => normalizeText(row?.[channelCol]) === "total mensal");

  const channels: RevenueChannel[] = [];
  for (let r = headerRowIndex + 1; r < matrix.length; r++) {
    const rawChannel = matrix[r]?.[channelCol];
    if (!rawChannel) continue;
    const channelKey = normalizeText(rawChannel);
    if (channelKey === "total mensal") continue;

    const monthly: RevenueMonth[] = specs.map((spec) => {
      const target = spec.targetCol === null ? null : toNumber(matrix[r]?.[spec.targetCol]);
      const revenue = toNumber(matrix[r]?.[spec.revenueCol]);

      return { month: spec.month, target, revenue };
    });

    if (
      monthly.some((month) => (month.target !== null && month.target !== 0) || month.revenue !== 0)
    ) {
      channels.push({ channel: String(rawChannel).trim(), months: monthly });
    }
  }

  let totals: RevenueMonth[];
  if (totalRow) {
    totals = specs.map((spec) => {
      const target = spec.targetCol === null ? null : toNumber(totalRow[spec.targetCol]);
      const revenue = toNumber(totalRow[spec.revenueCol]);

      return { month: spec.month, target, revenue };
    });
  } else {
    totals = specs.map((spec) => {
      const monthRows = channels
        .map((channel) => channel.months.find((month) => month.month === spec.month))
        .filter((month): month is RevenueMonth => Boolean(month));
      const targets = monthRows
        .map((month) => month.target)
        .filter((target): target is number => target !== null);
      const target = targets.length ? sum(targets) : null;
      const revenue = sum(monthRows.map((month) => month.revenue));

      return {
        month: spec.month,
        target,
        revenue,
      };
    });
  }

  const validMonths = totals
    .filter((month) => month.revenue !== 0 || (month.target !== null && month.target !== 0))
    .map((month) => month.month);
  if (!validMonths.length) return null;

  totals = totals.filter((month) => validMonths.includes(month.month));
  channels.forEach((channel) => {
    channel.months = channel.months.filter((month) => validMonths.includes(month.month));
  });

  const hasTargets = totals.some(
    (month) => month.target !== null && Math.abs(Number(month.target) || 0) > 0,
  );

  return {
    months: validMonths,
    channels,
    totals,
    hasTargets,
    sourceLayout: "legacy-blocks",
    targetMapping: [],
    targetReconciliation: [],
    reconciliation: [],
  };
}

export function parseRevenue(workbook: XLSX.WorkBook): ParserResult<ParsedRevenue> {
  const diagnostics: ParserDiagnostic[] = [];
  const sheetName = findSheet(workbook.SheetNames, EXPECTED_SHEET);

  if (!sheetName) {
    diagnostics.push({
      code: "revenue-sheet-missing",
      message: "Aba Faturamento por Canal de Venda não encontrada ou sem meses válidos.",
      severity: "warning",
    });
    return { data: null, diagnostics };
  }

  const matrix = matrixFor(workbook, sheetName);
  if (!matrix.length) {
    diagnostics.push({
      code: "revenue-sheet-empty",
      message: "Aba Faturamento por Canal de Venda não encontrada ou sem meses válidos.",
      sheet: sheetName,
      severity: "warning",
    });
    return { data: null, diagnostics };
  }

  const data =
    parseTwoBlockLayout(matrix) ?? parseSimpleMatrix(matrix) ?? parseLegacyBlocks(matrix);

  if (!data) {
    diagnostics.push({
      code: "revenue-invalid",
      message: "Aba Faturamento por Canal de Venda não encontrada ou sem meses válidos.",
      sheet: sheetName,
      severity: "error",
    });
    return { data: null, diagnostics };
  }

  return { data, diagnostics };
}
