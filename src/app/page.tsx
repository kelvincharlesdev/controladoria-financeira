export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-600">
        Controladoria Financeira
      </p>
      <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
        Fundação da migração
      </h1>
      <p className="max-w-xl text-base leading-7 text-slate-600">
        O dashboard legado é mantido localmente em <code>legacy/</code> e não é
        versionado. As regras de negócio, a importação de planilhas e as sete telas
        serão portadas nas próximas mudanças.
      </p>
    </main>
  );
}
