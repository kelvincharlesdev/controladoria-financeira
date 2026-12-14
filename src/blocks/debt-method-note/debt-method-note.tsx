export interface DebtMethodNoteProps {
  note: string;
}

export function DebtMethodNote({ note }: DebtMethodNoteProps) {
  return (
    <p className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-xs leading-6 text-slate-600">
      <strong>Como interpretar:</strong> {note}
    </p>
  );
}
