export interface ChartLike {
  destroy: () => void;
}

export type ChartConstructor = new (canvas: HTMLCanvasElement, config: unknown) => ChartLike;

export const CHART_COMPONENT_NAMES = [
  "BarController",
  "LineController",
  "CategoryScale",
  "LinearScale",
  "BarElement",
  "LineElement",
  "PointElement",
  "Tooltip",
  "Legend",
  "Filler",
] as const;

let runtimePromise: Promise<ChartConstructor> | null = null;

export function loadChartRuntime(): Promise<ChartConstructor> {
  if (runtimePromise) return runtimePromise;

  runtimePromise = import("chart.js")
    .then((module) => {
      module.Chart.register(
        ...CHART_COMPONENT_NAMES.map((name) => module[name]),
      );

      return module.Chart as unknown as ChartConstructor;
    })
    .catch((error: unknown) => {
      runtimePromise = null;
      throw error;
    });

  return runtimePromise;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;

  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
