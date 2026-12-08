import { ChartCanvas } from "@/components/chart-canvas";
import type { ChartCanvasProps } from "@/components/chart-canvas";

export interface HomeChartPanelProps {
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionAriaLabel?: string;
  onAction?: () => void;
  chart: ChartCanvasProps;
}

export function HomeChartPanel({
  title,
  subtitle,
  actionLabel,
  actionAriaLabel,
  onAction,
  chart,
}: HomeChartPanelProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">{subtitle}</p>
        </div>
        {actionLabel && onAction ? (
          <button
            type="button"
            aria-label={actionAriaLabel ?? actionLabel}
            onClick={onAction}
            className="whitespace-nowrap text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
      <div className="mt-4">
        <ChartCanvas {...chart} />
      </div>
    </section>
  );
}
