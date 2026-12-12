"use client";

import { Fragment, useState } from "react";

import { formatCurrencyDetailed, formatPercent, safeDivide } from "@/core/format";

export interface BudgetTableCategory {
  category: string;
  total: number;
}

export type BudgetTableSituationKey = "good" | "warning" | "critical";

export interface BudgetTableSituation {
  key: BudgetTableSituationKey;
  label: string;
}

export interface BudgetTableRow {
  category: string;
  budget: number;
  actual: number;
  deviation: number;
  executionDisplay: string;
  situation: BudgetTableSituation;
  categories: readonly BudgetTableCategory[];
}

export interface BudgetTableProps {
  rows: readonly BudgetTableRow[];
  initialExpanded?: readonly string[];
}

const PILL_CLASSES: Record<BudgetTableSituationKey, string> = {
  good: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  critical: "bg-red-100 text-red-800",
};

export function toggleExpanded(expanded: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(expanded);

  if (next.has(key)) next.delete(key);
  else next.add(key);

  return next;
}

export function BudgetTable({ rows, initialExpanded = [] }: BudgetTableProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(initialExpanded));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Execução orçamentária por Grupo Omie</h2>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
        O orçamento é controlado no nível do Grupo Omie. Clique no grupo para abrir as categorias
        que explicam o realizado; categorias não possuem orçamento individual nesta base.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Execução orçamentária por Grupo Omie</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Grupo / Categoria
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Orçamento
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Realizado
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">
                Desvio
              </th>
              <th scope="col" className="py-2 pr-3 font-semibold">
                Execução
              </th>
              <th scope="col" className="py-2 font-semibold">
                Situação
              </th>
            </tr>
          </thead>
          {rows.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={6} className="py-4 text-center text-sm text-slate-500">
                  Nenhum grupo encontrado para os filtros aplicados.
                </td>
              </tr>
            </tbody>
          ) : (
            rows.map((row, index) => {
              const key = `budget-group-${index}`;
              const regionId = `${key}-categories`;
              const isExpanded = expanded.has(key);

              return (
                <Fragment key={key}>
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <th scope="row" className="py-2 pr-3 text-left font-normal">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={regionId}
                          onClick={() => setExpanded((current) => toggleExpanded(current, key))}
                          className="text-left font-semibold text-slate-900 hover:text-slate-600"
                        >
                          {isExpanded ? "⌄" : "›"} {row.category}
                        </button>
                      </th>
                      <td className="py-2 pr-3 text-right text-slate-700">
                        {formatCurrencyDetailed(row.budget)}
                      </td>
                      <td className="py-2 pr-3 text-right text-slate-700">
                        {formatCurrencyDetailed(row.actual)}
                      </td>
                      <td
                        className={`py-2 pr-3 text-right font-semibold ${
                          row.deviation > 0 ? "text-red-600" : "text-emerald-700"
                        }`}
                      >
                        {formatCurrencyDetailed(row.deviation)}
                      </td>
                      <td className="py-2 pr-3 text-slate-700">{row.executionDisplay}</td>
                      <td className="py-2">
                        <span
                          className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${PILL_CLASSES[row.situation.key]}`}
                        >
                          {row.situation.label}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                  <tbody id={regionId} hidden={!isExpanded}>
                    {row.categories.map((category) => (
                      <tr key={category.category} className="border-b border-slate-100">
                        <th scope="row" className="py-2 pl-6 pr-3 text-left font-normal">
                          {category.category}
                        </th>
                        <td className="py-2 pr-3 text-right text-xs text-slate-500">
                          orçamento no nível do Grupo Omie
                        </td>
                        <td className="py-2 pr-3 text-right text-slate-700">
                          {formatCurrencyDetailed(category.total)}
                        </td>
                        <td className="py-2 pr-3 text-right text-xs text-slate-500">—</td>
                        <td className="py-2 pr-3 text-slate-700">
                          {formatPercent(safeDivide(category.total, row.actual))} do grupo
                        </td>
                        <td className="py-2">
                          <span className="whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                            Composição
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Fragment>
              );
            })
          )}
        </table>
      </div>
    </section>
  );
}
