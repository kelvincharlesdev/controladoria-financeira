import { describe, expect, it } from "vitest";

import type { ExpenseGroup, Revenue } from "@/types";

import { recalculateActiveMonths } from "./active-months";

const months = () => Array(12).fill(0);

function expenseGroup(monthIndex: number, value: number): ExpenseGroup {
  const actual = months();
  actual[monthIndex] = value;

  return { dre: "Administrativas", category: "Aluguel", actual };
}

function revenueWith(monthIndex: number, value: number): Revenue {
  const month = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ][monthIndex] as Revenue["totals"][number]["month"];

  return {
    months: [month],
    channels: [],
    totals: [{ month, revenue: value, target: null }],
  };
}

describe("recalculateActiveMonths", () => {
  it("unlocks a month from actual expense movement", () => {
    expect(
      recalculateActiveMonths({ expenseGroups: [expenseGroup(2, 10)] }),
    ).toEqual(["Janeiro", "Fevereiro", "Março"]);
  });

  it("does not unlock a month from budget alone", () => {
    expect(recalculateActiveMonths({})).toEqual(["Janeiro"]);
  });

  it("keeps January when nothing has movement", () => {
    expect(
      recalculateActiveMonths({ expenseGroups: [expenseGroup(0, 0)] }),
    ).toEqual(["Janeiro"]);
  });

  it("extends through the last active month", () => {
    expect(
      recalculateActiveMonths({
        expenseGroups: [expenseGroup(1, 10)],
        revenue: revenueWith(5, 20),
      }),
    ).toEqual([
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
    ]);
  });
});
