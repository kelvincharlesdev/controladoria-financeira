export interface PageErrorFallbackProps {
  onRetry: () => void;
}

export function PageErrorFallback({ onRetry }: PageErrorFallbackProps) {
  return (
    <section
      role="alert"
      aria-live="assertive"
      className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-950"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
        Controladoria Financeira
      </p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">
        Não foi possível exibir esta tela
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6">
        Ocorreu um erro inesperado ao montar a análise. Seus dados importados não foram
        alterados. Você pode tentar novamente ou escolher outra aba.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-800"
      >
        Tentar novamente
      </button>
    </section>
  );
}
