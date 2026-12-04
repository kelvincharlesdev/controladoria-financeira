import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import { parseRevenue } from "./revenue";

function workbookFrom(rows: unknown[][]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(rows),
    "Faturamento por Canal de Venda",
  );
  return workbook;
}

const twoBlockRows = [
  ["Mês", "Atacado", "Marketplace", "Total"],
  ["Janeiro", 100, 50, 200],
  ["Fevereiro", 10, 0, 0],
  ["Março", 7, 0, 7],
  ["Mês", "Atacado", "Marketplace", "Total"],
  ["Janeiro", 80, 20, 100],
  ["Fevereiro", 5, 5, 10],
];

describe("parseRevenue", () => {
  it("reads dynamic channels and prefers the explicit total", () => {
    const result = parseRevenue(workbookFrom(twoBlockRows));

    expect(result.diagnostics).toEqual([]);
    expect(result.data?.sourceLayout).toBe("monthly-matrix-with-goals-v2");
    expect(result.data?.months).toEqual(["Janeiro", "Fevereiro", "Março"]);
    expect(result.data?.totals).toEqual([
      { month: "Janeiro", revenue: 200, target: 100 },
      { month: "Fevereiro", revenue: 10, target: 10 },
      { month: "Março", revenue: 7, target: null },
    ]);
    expect(result.data?.hasTargets).toBe(true);
    expect(result.data?.channels.map((channel) => channel.channel)).toEqual([
      "Atacado",
      "Marketplace",
    ]);
    expect(result.data?.reconciliation[0]).toEqual({
      month: "Janeiro",
      total: 200,
      channelsTotal: 150,
      difference: 50,
    });
  });

  it("maps legacy goal rows to channel aliases", () => {
    const workbook = workbookFrom([
      ["Mês", "Atacado", "Varejo", "Total"],
      ["Janeiro", 100, 50, 150],
      ["CANAIS DE VENDA E METAS", "Janeiro"],
      ["Venda Atacado - Revendedores", 80],
      ["Venda Showroom - Loja Passos", 20],
      ["Total Kimika (Receita Bruta)", 100],
    ]);

    const result = parseRevenue(workbook);

    expect(result.data?.sourceLayout).toBe("monthly-matrix-with-goals");
    expect(result.data?.targetMapping).toHaveLength(2);
    expect(result.data?.totals).toEqual([{ month: "Janeiro", revenue: 150, target: 100 }]);
    expect(result.data?.channels[0].months[0]).toEqual({
      month: "Janeiro",
      revenue: 100,
      target: 80,
    });
  });

  it("treats present but all-zero goals as no targets", () => {
    const workbook = workbookFrom([
      ["Mês", "Atacado", "Varejo", "Total"],
      ["Janeiro", 100, 50, 150],
      ["CANAIS DE VENDA E METAS", "Janeiro"],
      ["Venda Atacado - Revendedores", 0],
      ["Venda Showroom - Loja Passos", 0],
      ["Total Kimika (Receita Bruta)", 0],
    ]);

    const result = parseRevenue(workbook);

    expect(result.data?.sourceLayout).toBe("monthly-matrix");
    expect(result.data?.hasTargets).toBe(false);
    expect(result.data?.totals[0]?.target).toBe(0);
  });

  it("falls back to the legacy block layout", () => {
    const workbook = workbookFrom([
      [null, "Janeiro", "Janeiro", "Janeiro"],
      ["Canal de Venda", "Metas", "Receita", "Diferença Mensal"],
      ["Atacado", 80, 100, 20],
      ["Varejo", 20, 50, 30],
      ["Total Mensal", 100, 150, 50],
    ]);

    const result = parseRevenue(workbook);

    expect(result.data?.sourceLayout).toBe("legacy-blocks");
    expect(result.data?.months).toEqual(["Janeiro"]);
    expect(result.data?.totals).toEqual([{ month: "Janeiro", revenue: 150, target: 100 }]);
    expect(result.data?.channels).toHaveLength(2);
  });

  it("warns when the sheet is missing", () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["x"]]), "Outra");

    const result = parseRevenue(workbook);

    expect(result.data).toBeNull();
    expect(result.diagnostics[0]?.code).toBe("revenue-sheet-missing");
  });
});
