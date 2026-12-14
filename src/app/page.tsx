import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 px-6">
      <h1 className="font-serif text-5xl font-semibold leading-tight">La tua libreria, sempre con te.</h1>
      <p className="text-lg text-stone-600 dark:text-stone-400">
        Tieni traccia dei libri letti e da leggere, guarda le tue statistiche e scopri cosa leggere dopo, con i consigli della nostra redazione.
      </p>
      <div className="flex gap-3">
        <Link href="/login" className="rounded-lg bg-amber-700 px-5 py-3 font-semibold text-white">Inizia</Link>
        <Link href="/blog" className="rounded-lg border border-stone-300 px-5 py-3 font-semibold dark:border-stone-700">Leggi il blog</Link>
      </div>
    </main>
  );
}
