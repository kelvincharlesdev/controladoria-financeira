"use client";

import { Fragment, useState } from "react";

import { formatCurrencyDetailed } from "@/core/format";
import type { PricingCompositionGroup } from "@/types";

export interface PricingCompositionProps {
  groups: readonly PricingCompositionGroup[];
  initialExpanded?: readonly string[];
}

export function toggleExpanded(
  expanded: ReadonlySet<string>,
  key: string,
): Set<string> {
  const next = new Set(expanded);

  if (next.has(key)) next.delete(key);
  else next.add(key);

  return next;
}

export function PricingComposition({
  groups,
  initialExpanded = [],
}: PricingCompositionProps) {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(initialExpanded),
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Composição dos Rateios</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Composição completa dos grupos considerados nos rateios. Clique em um grupo para
        visualizar as categorias e seus valores no período.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Composição dos Rateios</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th scope="col" className="py-2 pr-4 font-semibold">
                Grupo de despesas
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                Total no período
              </th>
            </tr>
          </thead>
          {groups.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={2} className="py-4 text-center text-slate-500">
                  Sem despesas elegíveis no período selecionado.
                </td>
              </tr>
            </tbody>
          ) : (
            groups.map((group) => {
              const isExpanded = expanded.has(group.key);
              const regionId = `${group.key}-categories`;

              return (
                <Fragment key={group.key}>
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <th scope="row" className="py-2 pr-4 text-left font-normal">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={regionId}
                          onClick={() =>
                            setExpanded((current) => toggleExpanded(current, group.key))
                          }
                          className="font-semibold text-slate-900 hover:text-slate-600"
                        >
                          ＋ {group.name}
                        </button>
                      </th>
                      <td className="py-2 text-right font-semibold text-slate-900">
                        {formatCurrencyDetailed(group.total)}
                      </td>
                    </tr>
                  </tbody>
                  <tbody id={regionId} hidden={!isExpanded}>
                    {group.categories.map((category) => (
                      <tr key={category.name} className="text-slate-600">
                        <th scope="row" className="py-2 pl-6 pr-4 text-left font-normal">
                          {category.name}
                        </th>
                        <td className="py-2 text-right">
                          {formatCurrencyDetailed(category.total)}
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
