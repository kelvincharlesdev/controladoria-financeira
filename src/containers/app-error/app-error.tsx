"use client";

export interface AppErrorProps {
  onRetry: () => void;
}

export function AppError({ onRetry }: AppErrorProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-6 py-12">
      <section
        role="alert"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Controladoria Financeira 2026
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Não foi possível carregar a aplicação
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Ocorreu um erro inesperado. Seus dados salvos não foram alterados. Tente recarregar a
          página para continuar.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
        >
          Tentar novamente
        </button>
      </section>
    </main>
  );
}
