import type { ReactNode } from "react";

export interface TopBarProps {
  actions?: ReactNode;
}

export function TopBar({ actions }: TopBarProps) {
  return (
    <header data-surface="dark" className="border-b border-slate-800 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <div
          aria-hidden="true"
          className="grid h-9 w-9 place-items-center rounded-lg bg-white text-lg font-black text-slate-950"
        >
          K
        </div>
        <strong className="text-base font-semibold tracking-tight">
          Controladoria Financeira 2026
        </strong>
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>
    </header>
  );
}
