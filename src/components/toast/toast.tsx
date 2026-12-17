export interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-6 left-1/2 z-50 w-full max-w-md -translate-x-1/2 px-4"
    >
      {message ? (
        <div
          data-surface="dark"
          className="pointer-events-auto flex items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"
        >
          <span className="leading-5">{message}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar aviso"
            className="rounded p-0.5 text-slate-300 hover:text-white"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
