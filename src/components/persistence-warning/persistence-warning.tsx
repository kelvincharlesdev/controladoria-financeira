export interface PersistenceWarningProps {
  visible?: boolean;
  onDismiss: () => void;
}

export function PersistenceWarning({ visible = true, onDismiss }: PersistenceWarningProps) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {visible ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          <p className="flex-1">
            <strong className="font-semibold">Não foi possível salvar as alterações.</strong> Os
            dados permanecem disponíveis enquanto esta aba estiver aberta. Verifique o
            armazenamento do navegador para manter a base entre sessões.
          </p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar aviso de armazenamento"
            className="rounded p-0.5 text-amber-800 hover:text-amber-950"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
