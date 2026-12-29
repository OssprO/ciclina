import { APP_NAME, SOURCE_URL } from '@ciclina/shared';

/** The page of phase 0: it proves the deployment. The calendar takes its place in phase 2. */
export function App() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <img src="/gata.svg" alt="" width={144} height={144} />
      <h1 className="text-2xl font-bold">{APP_NAME}</h1>
      <p className="text-base">Tu ciclo, en privado. Estamos preparando el calendario.</p>
      <a
        className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
        href={SOURCE_URL}
      >
        Ver el código fuente
      </a>
    </main>
  );
}
